import Quill from 'quill';
import type { BlockBlot, ContainerBlot, LinkedList } from 'parchment';
import TableHeader from './header';
import { Props } from '../types';

const Block = Quill.import('blots/block') as typeof BlockBlot;
const Container = Quill.import('blots/container') as typeof ContainerBlot;
const BlockEmbed = Quill.import('blots/block/embed');

// 텍스트박스 ID 생성 함수
export function textboxId(): string {
  return Math.random().toString(36).slice(2, 6);
}

// 텍스트박스 블록 (텍스트박스 내부의 텍스트 블록)
class TextboxBlock extends Block {
  static blotName = 'textbox-block';
  static className = 'ql-textbox-block';
  static tagName = 'P';

  next: this | null;
  parent: TextboxContainer;

  static create(value: string) {
    console.log('----> TextboxBlock.create', value);
    const node = super.create();
    if (value) {
      node.setAttribute('data-textbox-id', value);
    } else {
      node.setAttribute('data-textbox-id', textboxId());
    }
    return node;
  }

  static formats(domNode: Element) {
    console.log(
      '----> TextboxBlock.formats',
      domNode.getAttribute('data-textbox-id'),
      domNode
    );
    return domNode.getAttribute('data-textbox-id');
  }

  format(name: string, value: string | any) {
    console.log('----> TextboxBlock.format', name, value);
    const cellId = this.formats()[this.statics.blotName];
    if (name === TextboxContainer.blotName && value) {
      return this.wrap(name, value);
    } else if (name === 'header' && value) {
      console.log('----====> TextboxBlock.format', name, value);
      return this.replaceWith('textbox-header', { cellId, value });
    } else {
      super.format(name, value);
    }
  }

  formats() {
    const formats = this.attributes.values();
    const format = this.domNode.getAttribute('data-textbox-id');
    if (format != null) {
      formats[this.statics.blotName] = format;
    }
    return formats;
  }
}
const Header = Quill.import('formats/header') as typeof BlockBlot;
class TextboxHeader extends Header {
  static blotName = 'textbox-header';
  static className = 'ql-textbox-header';

  next: this | null;
  parent: TextboxContainer;

  static create(formats: Props) {
    console.log('----====> TextboxHeader.create', formats);
    const { cellId, value } = formats;
    const node = super.create(value);
    if (cellId) {
      node.setAttribute('data-textbox-id', cellId);
    }
    return node;
  }

  format(name: string, value: string) {
    console.log('----> TextboxHeader.format', name, value);
    if (name === TextboxContainer.blotName && value) {
      return this.wrap(name, value);
    } else if (name === 'header') {
      const cellId = this.domNode.getAttribute('data-textbox-id');
      if (!value) {
        // 헤더 포맷 제거 시 일반 TextboxBlock으로 변경
        this.replaceWith(TextboxBlock.blotName, cellId);
      } else {
        // 헤더 레벨 변경
        super.format(name, value);
      }
    } else {
      super.format(name, value);
    }
  }

  static formats(domNode: HTMLElement) {
    const cellId = domNode.getAttribute('data-textbox-id');
    const value = this.tagName.indexOf(domNode.tagName) + 1;
    return { cellId, value };
  }

  formats() {
    const formats = this.attributes.values();
    const format = this.statics.formats(this.domNode, this.scroll);
    if (format != null) {
      formats[this.statics.blotName] = format;
    }
    return formats;
  }
}

// 텍스트박스 컨테이너
class TextboxContainer extends Container {
  static blotName = 'textbox-container';
  static className = 'ql-textbox';
  static tagName = 'DIV';
  static allowedChildren = [TextboxBlock, TextboxHeader]; // 허용된 자식 요소 정의

  children: LinkedList<TextboxBlock | TextboxHeader>;
  next: this | null;
  parent: any;
  prev: this | null;

  static create(value: any) {
    const node = super.create() as HTMLElement;
    node.classList.add('ql-textbox');

    if (value && value.id) {
      node.setAttribute('data-textbox-id', value.id);
    }

    return node;
  }

  static formats(domNode: Element) {
    return {
      id: domNode.getAttribute('data-textbox-id'),
    };
  }

  formats() {
    const formats = this.statics.formats(this.domNode, this.scroll);
    return { [this.statics.blotName]: formats };
  }

  insertBefore(blot: any, ref?: any) {
    console.log('insertBefore??????????', blot, ref);
    super.insertBefore(blot, ref);

    // if (blot.statics.blotName === TextboxBlock.blotName) {
    //   super.insertBefore(blot, ref);
    // } else {
    //   const index = ref == null ? this.length() : ref.offset();
    //   const [block] = this.descendant(TextboxBlock, index);
    //   if (block) {
    //     // block.insertBefore(blot, ref);
    //   } else {
    //     // const textboxBlock = this.scroll.create(
    //     //   TextboxBlock.blotName,
    //     //   textboxId()
    //     // );
    //     // this.appendChild(textboxBlock);
    //   }
    // }
  }

  optimize(context: any) {
    super.optimize(context);

    // 빈 텍스트박스인 경우 기본 블록 추가
    if (this.children.length === 0) {
      console.log('optimize??????????');
      // const block = this.scroll.create(TextboxBlock.blotName, textboxId());
      // this.appendChild(block);
    }
  }
}

// 텍스트박스 임시 블록 (삽입 시 사용)
class TextboxTemporary extends Block {
  static blotName = 'textbox-temporary';
  static tagName = 'DIV';
  static className = 'ql-textbox-temporary';

  static create(value: any) {
    const node = super.create() as HTMLElement;
    node.classList.add('ql-textbox-temporary');
    node.style.display = 'none';

    if (value && value.id) {
      node.setAttribute('data-textbox-id', value.id);
    }

    return node;
  }

  static formats(domNode: Element) {
    return {
      id: domNode.getAttribute('data-textbox-id'),
    };
  }
}

console.log('----> TextboxHeader register!!!');
Quill.register(
  {
    'formats/textbox-header': TextboxHeader,
  },
  true
);

TextboxBlock.requiredContainer = TextboxContainer;
TextboxHeader.requiredContainer = TextboxContainer;

export { TextboxBlock, TextboxContainer, TextboxTemporary, TextboxHeader };
