import { Node, mergeAttributes, InputRule } from '@tiptap/core';
import katex from 'katex';

export const MathInline = Node.create({
  name: 'mathInline',
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return {
      latex: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-latex') || el.textContent || '',
        renderHTML: (attrs) => ({ 'data-latex': attrs.latex }),
      },
      displayMode: {
        default: false,
        parseHTML: (el) => el.getAttribute('data-display') === 'true',
        renderHTML: (attrs) => ({ 'data-display': String(attrs.displayMode) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-latex]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        class: node.attrs.displayMode
          ? 'katex-block my-2 block text-center'
          : 'katex-inline inline-block px-0.5',
      }),
      node.attrs.latex,
    ];
  },

  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement('span');
      dom.className = node.attrs.displayMode
        ? 'my-2 block rounded bg-blue-50/40 py-2 text-center cursor-pointer'
        : 'inline-block rounded bg-blue-50/40 px-1 cursor-pointer';
      dom.contentEditable = 'false';

      try {
        katex.render(node.attrs.latex || '\\text{?}', dom, {
          throwOnError: false,
          displayMode: Boolean(node.attrs.displayMode),
        });
      } catch {
        dom.textContent = node.attrs.latex;
      }

      return { dom };
    };
  },

  addInputRules() {
    return [
      // Block math: $$...$$
      new InputRule({
        find: /\$\$([^$]+)\$\$$/,
        handler: ({ state, range, match }) => {
          const latex = match[1].trim();
          state.tr.replaceWith(
            range.from,
            range.to,
            this.type.create({ latex, displayMode: true })
          );
        },
      }),
      // Inline math: $...$
      new InputRule({
        find: /(?<!\$)\$([^$\n]+)\$$/,
        handler: ({ state, range, match }) => {
          const latex = match[1].trim();
          state.tr.replaceWith(
            range.from,
            range.to,
            this.type.create({ latex, displayMode: false })
          );
        },
      }),
    ];
  },
});