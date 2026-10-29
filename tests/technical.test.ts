import { expect, it } from 'vitest';
import rehypeTechnical from '../src/lib/rehype-technical.mjs';

it('keeps Mermaid source readable while marking only diagrams for enhancement', () => {
  const tree: any = { type:'root', children:[{type:'element',tagName:'pre',properties:{},children:[{type:'element',tagName:'code',properties:{className:['language-mermaid']},children:[{type:'text',value:'graph LR; A-->B'}]}]}] };
  rehypeTechnical({base:'/takeoff-log/'})(tree);
  expect(tree.children[0].tagName).toBe('figure');
  expect(tree.children[0].properties['data-mermaid']).toBe(true);
  expect(JSON.stringify(tree)).toContain('graph LR; A--&gt;B'.replace('&gt;', '>'));
  expect(tree.children[0].children.some((n: any) => n.tagName === 'details' && n.properties.open)).toBe(true);
});

it('contains tables, makes unique heading anchors, and prefixes local Markdown images', () => {
  const tree: any = {type:'root',children:[{type:'element',tagName:'table',properties:{},children:[]},...[1,2].map(()=>({type:'element',tagName:'h2',properties:{},children:[{type:'text',value:'Technical notes'}]})),{type:'element',tagName:'img',properties:{src:'/images/figure.svg'},children:[]}]};
  rehypeTechnical({base:'/takeoff-log/'})(tree);
  expect(tree.children[0].properties.className).toContain('table-scroll');
  expect(tree.children[1].properties.id).toBe('technical-notes');
  expect(tree.children[2].properties.id).toBe('technical-notes-1');
  expect(tree.children[3].properties.src).toBe('/takeoff-log/images/figure.svg');
});

it('keeps links and images inside tables valid at a project base', () => {
  const link = {type:'element',tagName:'a',properties:{href:'/about/'},children:[]};
  const image = {type:'element',tagName:'img',properties:{src:'/images/figure.svg'},children:[]};
  const tree:any = {type:'root',children:[{type:'element',tagName:'table',properties:{},children:[{type:'element',tagName:'tbody',properties:{},children:[{type:'element',tagName:'tr',properties:{},children:[{type:'element',tagName:'td',properties:{},children:[link,image]}]}]}]}]};
  rehypeTechnical({base:'/takeoff-log/'})(tree);
  expect(link.properties.href).toBe('/takeoff-log/about/');
  expect(image.properties.src).toBe('/takeoff-log/images/figure.svg');
});

it('does not duplicate a base on a Markdown link to the project homepage', () => {
  const link = {type:'element',tagName:'a',properties:{href:'/takeoff-log'},children:[]};
  rehypeTechnical({base:'/takeoff-log/'})({type:'root',children:[link]});
  expect(link.properties.href).toBe('/takeoff-log/');
});
