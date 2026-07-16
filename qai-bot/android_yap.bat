@echo off
echo ========================================================
echo QAI WALLET - ANDROID CAPACITOR KURULUMU
echo ========================================================
echo.
echo Lutfen bekleyin, gerekli paketler yukleniyor... (Bu islem birkac dakika surebilir)
call npm install @capacitor/core @capacitor/android
call npm install -D @capacitor/cli

echo.
echo Capacitor baslatiliyor...
call npx cap init "QAI Wallet" com.qai.wallet --web-dir dist

echo.
echo Android platformu ekleniyor...
call npx cap add android

echo.
echo Dosyalar senkronize ediliyor...
call npx cap sync

echo.
echo ========================================================
echo TEBRIKLER! KURULUM TAMAMLANDI!
echo ========================================================
echo.
echo Artik "android" isimli yeni bir klasorunuz var.
echo Bu klasoru Android Studio ile acip Google Play icin .aab ciktisi alabilirsiniz.
echo.
pause
