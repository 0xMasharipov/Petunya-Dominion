!macro customHeader
  !ifndef MUI_HEADERIMAGE_RIGHT
    !define MUI_HEADERIMAGE_RIGHT
  !endif
  !ifndef MUI_BGCOLOR
    !define MUI_BGCOLOR "F4F0E5"
  !endif
  !ifndef MUI_TEXTCOLOR
    !define MUI_TEXTCOLOR "293A32"
  !endif
  !ifndef MUI_INSTFILESPAGE_COLORS
    !define MUI_INSTFILESPAGE_COLORS "293A32 F4F0E5"
  !endif
!macroend
!macro customInstall
  DetailPrint "Installing game assets. Multiplayer connects Windows and Linux captains."
!macroend
