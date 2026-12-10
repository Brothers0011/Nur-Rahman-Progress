import type { DomainDict } from '../types';

// الأسرة: ولي الأمر، الطالب، الحسابات، البطاقات. المالك: م7.
const family: DomainDict<'family'> = {
  addParent: 'Добавить родителя',
  editParent: 'Редактировать родителя',
  addNewParent: 'Добавить нового родителя',
  searchParents: 'Поиск родителей...',
  noParentsFound: 'Родители не найдены',
  usernamePlaceholder: 'Имя пользователя',
  passwordPlaceholder: 'Пароль',
  leaveEmptyToKeepCurrent: 'Оставьте пустым, чтобы сохранить текущий',
  presentStudentsInClass: 'Присутствующие ученики на уроке',
  clickToDownloadSummaryHint: 'Нажмите «Скачать файл», чтобы сформировать карточку достижений',
  noPresentStudentsYet: 'На этом уроке пока нет отмеченных учеников',
  registerAttendanceFirstHint: 'Пожалуйста, сначала отметьте посещаемость через кнопку «Журнал посещаемости».',
  downloadFileBtn: 'Скачать файл',
  chooseCardTheme: 'Выберите оформление карточки',
  forStudent: 'Для ученика',
  levelOneTheme: '1-й уровень',
  levelTwoTheme: '2-й уровень',
  exportingFile: 'Экспорт...',
  summaryExportSuccess: 'Карточка достижений A5 для {name} успешно экспортирована',
  summaryExportError: 'Не удалось создать PDF-файл',
  loadingPresentStudents: 'Загрузка списка присутствующих учеников...',
  fetchPresentStudentsError: 'Ошибка при загрузке списка присутствующих учеников',
  downloadSuccessTitle: 'Загрузка успешна',
};

export default family;
