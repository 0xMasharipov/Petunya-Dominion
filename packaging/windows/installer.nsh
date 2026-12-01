!macro customHeader
  !ifndef MUI_HEADERIMAGE_RIGHT
    !define MUI_HEADERIMAGE_RIGHT
  !endif
  !ifndef MUI_BGCOLOR
    !define MUI_BGCOLOR "0B1828"
  !endif
  !ifndef MUI_TEXTCOLOR
    !define MUI_TEXTCOLOR "EEE0C2"
  !endif
  !ifndef MUI_INSTFILESPAGE_COLORS
    !define MUI_INSTFILESPAGE_COLORS "EEE0C2 0B1828"
  !endif
!macroend
!macro customInstall
  DetailPrint "Installing game assets. Multiplayer connects Windows and Linux captains."
!macroend
