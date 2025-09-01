import Quill from 'quill';
import Delta from 'quill-delta';
import type { EmitterSource, Range } from 'quill';
import {
  TextboxBlock,
  TextboxContainer,
  TextboxTemporary,
  textboxId,
} from './formats/textbox';
import ToolbarTextbox from './ui/toolbar-textbox';
import Container from 'quill/blots/container';
import { BlockBlot } from 'parchment';
import Toolbar from 'quill/modules/toolbar';

const Module = Quill.import('core/module');

interface TextboxOptions {
  toolbarTextbox?: boolean;
}

class TextboxModule extends Module {
  options: TextboxOptions;

  static register() {
    Quill.register(TextboxBlock, true);
    Quill.register(TextboxContainer, true);
    Quill.register(TextboxTemporary, true);
    Quill.register(
      {
        'formats/textbox': ToolbarTextbox,
      },
      true
    );
  }

  constructor(quill: Quill, options: TextboxOptions = {}) {
    super(quill, options);
    this.options = options;
    this.registerToolbarTextbox(options.toolbarTextbox);
    this.listenDeleteTextbox();
  }

  insertTextbox() {
    const range = this.quill.getSelection(true);
    if (range == null) return;

    console.log('insertTextbox??????????');
    // 텍스트박스 내부에서는 새 텍스트박스 생성 불가
    if (this.isInTextbox(range)) return;

    const id = textboxId();
    const [, offset] = this.quill.getLine(range.index);
    const isExtra = offset !== 0;
    const _offset = isExtra ? 2 : 1;
    const extraDelta = isExtra ? new Delta().insert('\n') : new Delta();

    // const delta = new Delta()
    //   .retain(range.index)
    //   .delete(range.length)
    //   .concat(extraDelta)
    //   .insert('\n', { [TextboxTemporary.blotName]: { id } });
    // // .insert('\n', { [TextboxBlock.blotName]: id });
    // // .insert('\n', { [TextboxContainer.blotName]: { id } })
    // // .insert('\n', { [TextboxBlock.blotName]: id });

    // this.quill.updateContents(delta, Quill.sources.USER);
    // this.quill.setSelection(range.index + _offset + 1, Quill.sources.SILENT);
    console.log('insertTextbox2??????????');

    // formatLine을 사용하여 현재 라인을 텍스트박스 포맷으로 변경
    if (range.length > 0) {
      // 선택된 텍스트가 있는 경우, 해당 라인들을 텍스트박스로 포맷
      this.quill.formatLine(
        range.index,
        range.length,
        TextboxTemporary.blotName,
        { id },
        Quill.sources.USER
      );
    } else {
      // 선택된 텍스트가 없는 경우, 현재 라인을 텍스트박스로 포맷
      if (isExtra) {
        // 라인 중간에 커서가 있는 경우, 새 라인을 추가하고 포맷 적용
        this.quill.insertText(range.index, '\n', Quill.sources.USER);
        this.quill.formatLine(
          range.index + 1,
          1,
          TextboxTemporary.blotName,
          { id },
          Quill.sources.USER
        );
        this.quill.setSelection(range.index + 2, Quill.sources.SILENT);
      } else {
        console.log('라인 시작에 커서가 있는 경우, 현재 라인을 포맷');
        // 라인 시작에 커서가 있는 경우, 현재 라인을 포맷
        this.quill.formatLine(
          range.index,
          1,
          TextboxTemporary.blotName,
          // TextboxContainer.blotName,
          { id },
          Quill.sources.USER
        );
        this.quill.setSelection(range.index + 1, Quill.sources.SILENT);
      }
    }
  }

  getTextbox(
    range = this.quill.getSelection()
  ): [TextboxContainer | null, TextboxBlock | null, number] {
    if (range == null) return [null, null, -1];
    const [block, offset] = this.quill.getLine(range.index);

    if (block == null || block.statics.blotName !== TextboxBlock.blotName) {
      return [null, null, -1];
    }

    const textboxContainer = block.parent as TextboxContainer;
    return [textboxContainer, block as BlockBlot as TextboxBlock, offset];
  }

  private isInTextbox(range: Range): boolean {
    const formats = this.quill.getFormat(range.index);
    return !!formats[TextboxBlock.blotName];
  }

  private registerToolbarTextbox(toolbarTextbox?: boolean) {
    if (!toolbarTextbox) return;

    const toolbar = this.quill.getModule('toolbar') as unknown as Toolbar;
    if (!toolbar) return;

    const button = toolbar.container.querySelector('button.ql-textbox');
    if (!button) return;

    button.addEventListener('click', () => {
      this.insertTextbox();
    });
  }

  // 빈 텍스트박스 자동 삭제
  private listenDeleteTextbox() {
    this.quill.on(Quill.events.TEXT_CHANGE, (delta, old, source) => {
      if (source !== Quill.sources.USER) return;

      const textboxes = this.quill.scroll.descendants(TextboxContainer);
      if (!textboxes.length) return;

      console.log('deleteTextboxes??????????', textboxes.length);
      const deleteTextboxes: TextboxContainer[] = [];
      textboxes.forEach((textbox) => {
        const blocks = textbox.descendants(TextboxBlock);
        const hasContent = blocks.some((block) => block.length() > 1);
        if (!hasContent) {
          deleteTextboxes.push(textbox);
        }
      });

      if (deleteTextboxes.length) {
        for (const textbox of deleteTextboxes) {
          textbox.remove();
        }
        this.quill.update(Quill.sources.API);
      }
    });

    // 임시 텍스트박스를 실제 텍스트박스로 변환
    this.quill.on(Quill.events.TEXT_CHANGE, (delta, old, source) => {
      if (source !== Quill.sources.USER) return;

      const temporaries = this.quill.scroll.descendants(TextboxTemporary);
      for (const temporary of temporaries) {
        const formats = temporary.formats();
        const tempValue = formats[TextboxTemporary.blotName];

        if (tempValue && tempValue.id) {
          const container = this.quill.scroll.create(
            TextboxContainer.blotName,
            { id: tempValue.id }
          ) as Container;
          const block = this.quill.scroll.create(
            TextboxBlock.blotName,
            tempValue.id
          );
          container.appendChild(block);
          console.log('replaceWith??????????');
          temporary.replaceWith(container);
        }
      }

      if (temporaries.length > 0) {
        this.quill.update(Quill.sources.API);
      }
    });
  }
}

export default TextboxModule;
