import Quill from 'quill';
import type { InlineBlot } from 'parchment';
import textboxIcon from '../assets/icon/textbox.svg';

const Inline = Quill.import('blots/inline') as typeof InlineBlot;
const icons = Quill.import('ui/icons');
// @ts-expect-error
icons['textbox'] = textboxIcon;

class ToolbarTextbox extends Inline {}

export default ToolbarTextbox;
