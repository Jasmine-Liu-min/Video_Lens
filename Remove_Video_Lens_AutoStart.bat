@echo off
setlocal
reg delete "HKCU\Software\Google\Chrome\NativeMessagingHosts\com.videolens.asr" /f
 echo Auto-start registration removed. Python environment and model cache are kept.
 pause
