import type { DomainDict } from '../types';

// الأسرة: ولي الأمر، الطالب، الحسابات، البطاقات. المالك: م7.
const family: DomainDict<'family'> = {
  addParent: 'Elternteil hinzufügen',
  editParent: 'Elternteil bearbeiten',
  addNewParent: 'Neuen Elternteil hinzufügen',
  searchParents: 'Eltern suchen...',
  noParentsFound: 'Keine Eltern gefunden',
  usernamePlaceholder: 'Benutzername',
  passwordPlaceholder: 'Passwort',
  leaveEmptyToKeepCurrent: 'Leer lassen, um das aktuelle zu behalten',
  presentStudentsInClass: 'Anwesende Schüler im Unterricht',
  clickToDownloadSummaryHint: 'Klicken Sie auf Datei herunterladen, um die Leistungskarte zu erstellen',
  noPresentStudentsYet: 'In diesem Kurs wurden noch keine Schüler als anwesend eingetragen',
  registerAttendanceFirstHint: 'Bitte erfassen Sie die Anwesenheit zuerst über die Schaltfläche "Anwesenheit".',
  downloadFileBtn: 'Datei herunterladen',
  chooseCardTheme: 'Kartendesign wählen',
  forStudent: 'Für Schüler',
  levelOneTheme: 'Stufe 1',
  levelTwoTheme: 'Stufe 2',
  exportingFile: 'Wird exportiert...',
  summaryExportSuccess: 'A5-Leistungskarte für {name} erfolgreich exportiert',
  summaryExportError: 'Fehler beim Erstellen der PDF-Datei',
  loadingPresentStudents: 'Anwesende Schüler werden geladen...',
  fetchPresentStudentsError: 'Fehler beim Abrufen der anwesenden Schüler',
  downloadSuccessTitle: 'Download erfolgreich',
};

export default family;
