; Include BEFORE !include MUI2.nsh and before declaring MUI pages.
; This brands a future NSIS installer; it supplies no application payload.
!ifndef PETUNYA_BRANDING_INCLUDED
!define PETUNYA_BRANDING_INCLUDED
!ifndef PETUNYA_INSTALLER_ART_DIR
  !define PETUNYA_INSTALLER_ART_DIR "${__FILEDIR__}\assets"
!endif

!define MUI_ICON "${PETUNYA_INSTALLER_ART_DIR}\installerIcon.ico"
!define MUI_UNICON "${PETUNYA_INSTALLER_ART_DIR}\uninstallerIcon.ico"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "${PETUNYA_INSTALLER_ART_DIR}\installerHeader.bmp"
!define MUI_WELCOMEFINISHPAGE_BITMAP "${PETUNYA_INSTALLER_ART_DIR}\installerSidebar.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "${PETUNYA_INSTALLER_ART_DIR}\uninstallerSidebar.bmp"
!define MUI_BGCOLOR "0B1828"
!define MUI_TEXTCOLOR "EEE0C2"
!define MUI_INSTFILESPAGE_COLORS "EEE0C2 0B1828"
!define MUI_ABORTWARNING
!endif
