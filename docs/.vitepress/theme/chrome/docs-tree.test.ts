import { describe, expect, it } from 'vitest'
import { branches, breadcrumb, buildTree, expandedKeys, fileCount, filterTree, folderKey, openStateFrom } from './docs-tree'

const groups = [
  { text: 'Getting Started', items: [{ text: 'Introduction', link: '/blocks/docs' }, { text: 'Installation', link: '/blocks/docs/installation.html' }] },
  { text: 'Hero', categoryLink: '/blocks/hero', items: [{ text: 'hero-01', link: '/blocks/docs/hero-01' }, { text: 'hero-02', link: '/blocks/docs/hero-02', isNew: true }] },
  { text: 'Login', categoryLink: '/blocks/login', items: [{ text: 'login-01', link: '/blocks/docs/login-01' }] },
  { items: [{ text: 'orphan', link: '/x' }] },
]

describe('docs tree', () => {
  const tree = buildTree(groups)

  it('turns groups into folders and pages into files with normalized keys', () => {
    expect(tree.map(f => f.key)).toEqual(['folder:Getting Started', 'folder:Hero', 'folder:Login'])
    expect(tree[0].children!.map(c => c.key)).toEqual(['/blocks/docs', '/blocks/docs/installation'])
    expect(tree[1].href).toBe('/blocks/hero')
    expect(tree[1].children![1]).toMatchObject({ label: 'hero-02', isNew: true })
    expect(fileCount(tree)).toBe(5)
  })

  it('opens only the active folder by default, and respects the reader’s choices', () => {
    expect(expandedKeys(tree, '/blocks/docs/hero-02.html', {})).toEqual([folderKey('Hero')])
    expect(expandedKeys(tree, '/blocks/hero', {})).toEqual([folderKey('Hero')])
    expect(expandedKeys(tree, '/blocks/docs/hero-02', { [folderKey('Hero')]: false, [folderKey('Login')]: true })).toEqual([folderKey('Login')])
  })

  it('records open/closed per folder from the expanded list', () => {
    expect(openStateFrom(tree, [folderKey('Login')], { 'folder:Gone': true })).toEqual({
      'folder:Gone': true,
      'folder:Getting Started': false,
      'folder:Hero': false,
      'folder:Login': true,
    })
  })

  it('filters files by every word, keeps whole folders whose name matches, drops empty folders', () => {
    expect(filterTree(tree, 'hero 02').map(f => [f.label, f.children!.map(c => c.label)])).toEqual([['Hero', ['hero-02']]])
    expect(filterTree(tree, 'LOGIN').map(f => [f.label, f.children!.length])).toEqual([['Login', 1]])
    expect(filterTree(tree, 'nothing-here')).toEqual([])
    expect(filterTree(tree, '  ')).toHaveLength(3)
  })

  it('builds a breadcrumb section › folder › page', () => {
    const section = { label: 'Blocks', href: '/blocks/docs' }
    expect(breadcrumb(tree, '/blocks/docs/login-01', section)).toEqual([section, { label: 'Login', href: '/blocks/login' }, { label: 'login-01' }])
    expect(breadcrumb(tree, '/blocks/hero', section)).toEqual([section, { label: 'Hero', href: '/blocks/hero' }])
    expect(breadcrumb(tree, '/elsewhere', section)).toEqual([section])
  })
})

describe('docs tree width', () => {
  it('clamps, reads stored values safely, and builds a self-contained head script', async () => {
    const { clampWidth, readWidth, TREE_WIDTH_SCRIPT, TREE_WIDTH_MIN, TREE_WIDTH_MAX, TREE_WIDTH_DEFAULT } = await import('./docs-tree-width')
    expect(clampWidth(100)).toBe(TREE_WIDTH_MIN)
    expect(clampWidth(9999)).toBe(TREE_WIDTH_MAX)
    expect(clampWidth(Number.NaN)).toBe(TREE_WIDTH_DEFAULT)
    expect(readWidth(null)).toBeNull()
    expect(readWidth('abc')).toBeNull()
    expect(readWidth('300.4')).toBe(300)
    // Skrip head berjalan sendiri: menyetel variabel CSS dari localStorage, dengan batas.
    localStorage.setItem('kliping:v1:docs-tree-width', '9999')
    new Function(TREE_WIDTH_SCRIPT)()
    expect(document.documentElement.style.getPropertyValue('--docs-tree-width')).toBe(`${TREE_WIDTH_MAX}px`)
    localStorage.setItem('kliping:v1:docs-tree-width', 'broken')
    document.documentElement.style.removeProperty('--docs-tree-width')
    new Function(TREE_WIDTH_SCRIPT)()
    expect(document.documentElement.style.getPropertyValue('--docs-tree-width')).toBe('')
  })
})

describe('gallery category tree (UI-11.3)', () => {
  const tree = buildTree([
    { text: 'Getting Started', items: [{ text: 'Introduction', link: '/blocks/docs' }, { text: 'Credits', link: '/credits' }] },
    { text: 'Hero', categoryLink: '/blocks/hero', items: [{ text: 'hero-01', link: '/blocks/docs/hero-01' }, { text: 'hero-02', link: '/blocks/docs/hero-02' }] },
    { text: 'Login', categoryLink: '/blocks/login', items: [{ text: 'login-01', link: '/blocks/docs/login-01' }] },
  ])

  it('keeps category folders with their pages as children', () => {
    expect(tree.map(n => `${n.label}:${n.children?.length}`)).toEqual(['Getting Started:2', 'Hero:2', 'Login:1'])
  })

  it('opens the category of the current page, and the category on its own page', () => {
    expect(expandedKeys(tree, '/blocks/docs/hero-02', {})).toEqual([folderKey('Hero')])
    expect(expandedKeys(tree, '/blocks/login', {})).toEqual([folderKey('Login')])
    expect(expandedKeys(tree, '/blocks/docs/hero-01', { [folderKey('Login')]: true })).toEqual([folderKey('Hero'), folderKey('Login')])
  })
})

describe('branches (UI-11.7)', () => {
  const tree = buildTree([
    { text: 'Components', items: [{ text: 'Accordion', link: '/components/accordion' }, { text: 'Alert', link: '/components/alert' }, { text: 'Button', link: '/components/button' }, { text: 'Card', link: '/components/card' }] },
    { text: 'More', items: [{ text: 'About', link: '/about' }] },
  ])

  it('traces the trunk down to the current page', () => {
    const b = branches(tree, '/components/button')
    expect(['accordion', 'alert', 'button', 'card'].map(n => b.get(`/components/${n}`)!.state)).toEqual(['traced', 'traced', 'current', 'idle'])
    expect(b.get('/about')!.state).toBe('idle')
  })

  it('marks the last page of each folder and keeps the order', () => {
    const b = branches(tree, '/elsewhere')
    expect(b.get('/components/card')).toEqual({ index: 3, last: true, state: 'idle' })
    expect(b.get('/components/alert')!.last).toBe(false)
    expect(b.get('/about')).toEqual({ index: 0, last: true, state: 'idle' })
  })
})
