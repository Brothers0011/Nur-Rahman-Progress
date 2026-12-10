import type { FullDict } from '../types';

// أداة "تعديل النصوص" في النسخة التجريبية (src/i18n/editor). المالك: م4.
const editor: FullDict<'editor'> = {
  textEditButton: 'Metinleri düzenle',
  textEditTitle: 'Metin düzenleme modu',
  textEditHint: 'Değiştirmek için herhangi bir metne dokunun. Bu modda düğmeler çalışmaz.',
  textEditDone: 'Bitti',
  textEditMyEdits: 'Düzenlemelerim ({n})',
  textEditCurrent: 'Şu anki metin',
  textEditNew: 'İstediğiniz gibi yazın',
  textEditNote: 'Ekip için not (isteğe bağlı)',
  textEditNotePlaceholder: 'Örneğin: Bu üslubu tüm sitede istiyorum',
  textEditSave: 'Kaydet',
  textEditCancel: 'İptal',
  textEditUndo: 'İlk metne geri dön',
  textEditSavedTeam: 'Kaydedildi ve ekibe ulaştı',
  textEditSavedLocal: 'Yalnızca bu cihazda kaydedildi, ekibe ulaşmadı. Bağlantıyı Claude hesabınızdan açın.',
  textEditEmpty: 'Henüz hiçbir metni düzenlemediniz.',
  textEditNoText: 'Burada metin yok. Kelimelerin üzerine dokunun.',
  textEditWas: 'Önceki: {text}',
  textEditSaving: 'Kaydediliyor...',
  textEditError: 'Kaydedilemedi. Lütfen tekrar deneyin.',
  textEditClose: 'Kapat',
  textEditHide: 'Burada hiçbir şey yazmasın',
  textEditHidden: '(hiçbir şey)',
  textEditTeamTag: 'Ekip önerisi',
};

export default editor;
