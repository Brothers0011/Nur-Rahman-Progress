import type { FullDict } from '../types';

// أداة "تعديل النصوص" في النسخة التجريبية (src/i18n/editor). المالك: م4.
const editor: FullDict<'editor'> = {
  textEditButton: 'Edit texts',
  textEditTitle: 'Text editing mode',
  textEditHint: 'Tap any text to rewrite it in your own words. Buttons do not work in this mode.',
  textEditDone: 'Done',
  textEditMyEdits: 'My edits ({n})',
  textEditCurrent: 'Current text',
  textEditNew: 'Write it the way you like',
  textEditNote: 'Note for the team (optional)',
  textEditNotePlaceholder: 'For example: I want this style across the site',
  textEditSave: 'Save',
  textEditCancel: 'Cancel',
  textEditUndo: 'Restore the original text',
  textEditSavedTeam: 'Saved and sent to the team',
  textEditSavedLocal: 'Saved on this device only and not sent to the team. Open the link from your Claude account.',
  textEditEmpty: 'You have not edited any text yet.',
  textEditNoText: 'There is no text here. Tap the words themselves.',
  textEditWas: 'Was: {text}',
  textEditSaving: 'Saving...',
  textEditError: 'Could not save. Please try again.',
  textEditClose: 'Close',
  textEditHide: 'Show nothing here',
  textEditHidden: '(nothing)',
  textEditTeamTag: 'Team suggestion',
};

export default editor;
