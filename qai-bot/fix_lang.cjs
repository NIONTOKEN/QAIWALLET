const fs = require('fs');
const path = require('path');

const applyReplacements = (file, replacements) => {
    let content = fs.readFileSync(file, 'utf8');
    for (const [oldStr, newStr] of replacements) {
        content = content.split(oldStr).join(newStr);
    }
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${path.basename(file)}`);
};

// 1. UPDATE HOME.JSX
applyReplacements('./src/components/Home.jsx', [
    [`'MARKET SENTIMENT'`, `{t ? t('home.marketSentiment') || 'MARKET SENTIMENT' : 'MARKET SENTIMENT'}`],
    [`>{marketData.greedText} (`, `>{t ? t('home.greed_' + marketData.greedText) || marketData.greedText : marketData.greedText} (`],
    [`'BTC DOM (BTCD)'`, `{t ? t('home.btcDom') || 'BTC DOM (BTCD)' : 'BTC DOM (BTCD)'}`],
    [`'TREND'`, `{t ? t('home.trend') || 'TREND' : 'TREND'}`],
    [`'BULL' : marketData.greed < 45 ? 'BEAR' : 'NEUTRAL'`, `(t ? t('home.bull') : 'BULL') : marketData.greed < 45 ? (t ? t('home.bear') : 'BEAR') : (t ? t('home.neutral') : 'NEUTRAL')`],
    [`'Yeni Cüzdan = 50 TASTE HEDİYE!'`, `{t ? t('home.tasteWelcomeTitle') || 'Yeni Cüzdan = 50 TASTE HEDİYE!' : 'Yeni Cüzdan = 50 TASTE HEDİYE!'}`],
    [`'QAI cüzdanını ilk kez açtın mu? Telegram kanalımıza katıl ve 50 TASTE ödülünü al!'`, `{t ? t('home.tasteWelcomeDesc') || '...' : 'QAI cüzdanını ilk kez açtın mu? Telegram kanalımıza katıl ve 50 TASTE ödülünü al!'}`],
    [`'📩 @QAI_WALLET – 50 TASTE Talep Et'`, `{t ? t('home.tasteWelcomeClaimBtn') || '📩 @QAI_WALLET – 50 TASTE Talep Et' : '📩 @QAI_WALLET – 50 TASTE Talep Et'}`],
    [`label: '🔥 Trend'`, `label: t ? t('home.trendingTab') || '🔥 Trend' : '🔥 Trend'`],
    [`{isManageMode ? 'SAVE' : 'MANAGE ASSETS'}`, `{isManageMode ? (t ? t('home.saveBtn') : 'SAVE') : (t ? t('home.manageAssets') : 'MANAGE ASSETS')}`],
    [`'FİYAT GRAFİĞİ'`, `{t ? t('home.priceChart') || 'FİYAT GRAFİĞİ' : 'FİYAT GRAFİĞİ'}`],
    [`label: 'Gönder'`, `label: t ? t('home.sendAction') || 'Gönder' : 'Gönder'`],
    [`label: 'Al'`, `label: t ? t('home.receiveAction') || 'Al' : 'Al'`],
    [`'CÜZDAN ADRESİNİZ ('`, `(t ? t('home.walletAddressTitle') || 'CÜZDAN ADRESİNİZ ' : 'CÜZDAN ADRESİNİZ ') + '('`],
    [`'TOKEN KONTRAT ADRESİ'`, `{t ? t('home.tokenContractTitle') || 'TOKEN KONTRAT ADRESİ' : 'TOKEN KONTRAT ADRESİ'}`],
    [`{copied ? 'Kopyalandı' : 'Kopyala'}`, `{copied ? (t ? t('home.copiedBtn') : 'Kopyalandı') : (t ? t('home.copyBtn') : 'Kopyala')}`],
    [`'İŞLEM GEÇMİŞİ'`, `{t ? t('home.txHistoryTitle') || 'İŞLEM GEÇMİŞİ' : 'İŞLEM GEÇMİŞİ'}`],
    [`'Piyasa Taranıyor...'`, `(t ? t('home.scanning') || 'Piyasa Taranıyor...' : 'Piyasa Taranıyor...')`],
    [`'BOĞA'`, `(t ? t('home.bull') || 'BOĞA' : 'BOĞA')`],
    [`'AYI'`, `(t ? t('home.bear') || 'AYI' : 'AYI')`],
    [`'NÖTR'`, `(t ? t('home.neutral') || 'NÖTR' : 'NÖTR')`],
    [`'Nötr'`, `'neutral'`],
    [`'Aşırı Açgözlü'`, `'extremeGreed'`],
    [`'Açgözlü'`, `'greed'`],
    [`'Aşırı Korku'`, `'extremeFear'`],
    [`'Korku'`, `'fear'`],
    [`'Nötr'`, `'neutral'`],
    [`greedText: val > 50 ? 'greed' : 'fear'`, `greedText: val > 50 ? 'greed' : 'fear'`],
    [`greedText: val > 50 ? 'Açgözlü' : 'Korku'`, `greedText: val > 50 ? 'greed' : 'fear'`],
    // "Yükleniyor..." vs replace
    [`Yükleniyor...`, `{t ? t('home.loading') || 'Yükleniyor...' : 'Yükleniyor...'}`],
    [`Cüzdanlarım`, `{t ? t('home.myWallets') || 'Cüzdanlarım' : 'Cüzdanlarım'}`],
    [`Add New Wallet`, `{t ? t('home.addWalletBtn') || 'Add New Wallet' : 'Add New Wallet'}`]
]);

// 2. UPDATE GAMESHUB.JSX
applyReplacements('./src/components/GamesHub.jsx', [
    [`'Kazanım Merkezi'`, `(t ? t('games.earnCenter') : 'Kazanım Merkezi')`],
    [`'🎡 Çarkıfelek'`, `(t ? t('games.spinWheelTab') : '🎡 Çarkıfelek')`],
    [`'⛏️ APY Madenciliği'`, `(t ? t('games.apyMining') : '⛏️ APY Madenciliği')`],
    [`'🎁 Günlük Ödül'`, `(t ? t('games.dailyRewardTab') : '🎁 Günlük Ödül')`],
    [`Çevir, stake et, görevleri tamamla, büyük ödüllere ulaş!`, `{t ? t('games.earnCenterDesc') : 'Çevir, stake et, görevleri tamamla, büyük ödüllere ulaş!'}`],
    [`MEGA JACKPOT`, `{t ? t('games.megaJackpot') : 'MEGA JACKPOT'}`],
    [`1.5 Milyonuncu oyuncuya özel ikramiye havuzda!`, `{t ? t('games.megaDesc') : '1.5 Milyonuncu oyuncuya özel ikramiye havuzda!'}`],
    [`JACKPOT`, `{t ? t('games.jackpot') : 'JACKPOT'}`],
    [`BİRİKEN HAVUZ`, `{t ? t('games.totalPot') : 'BİRİKEN HAVUZ'}`],
    [`'Çarkıfelek'`, `t ? t('games.spinTitle') : 'Çarkıfelek'`],
    [`'Tüm Coinler'`, `t ? t('games.allCoins') : 'Tüm Coinler'`],
    [`'Madencilik'`, `t ? t('games.miningTitle') : 'Madencilik'`],
    [`'APY havuzları'`, `t ? t('games.apyPools') : 'APY havuzları'`],
    [`'Günlük Ödül'`, `t ? t('games.dailyReward') : 'Günlük Ödül'`],
    [`PUANLARIM`, `{t ? t('home.myPoints') || 'PUANLARIM' : 'PUANLARIM'}`],
    [`SPIN SAYIM`, `{t ? t('games.spinCount') : 'SPIN SAYIM'}`],
    [`KAZANDIN!`, `{t ? t('games.youWon') || 'KAZANDIN!' : 'KAZANDIN!'}`],
    [`Bu sefer şans yok, tekrar dene!`, `{t ? t('games.noLuck') : 'Bu sefer şans yok, tekrar dene!'}`],
    [`Bedava Çevirme Kazandın!`, `{t ? t('games.freeSpinWon') : 'Bedava Çevirme Kazandın!'}`],
    [`Kazandın!`, `{t ? t('games.wonCoin') || 'Kazandın!' : 'Kazandın!'}`],
    [`Ödülü Talep Et`, `{t ? t('games.claimPrize') : 'Ödülü Talep Et'}`],
    [`ÖDEME KULLANILACAK VARLIK`, `{t ? t('games.paymentAsset') : 'ÖDEME KULLANILACAK VARLIK'}`],
    [`ÇEVİRME TUTARI (USD)`, `{t ? t('games.spinAmount') : 'ÇEVİRME TUTARI (USD)'}`],
    [`Min $1 · Max $100`, `{t ? t('games.minMax') : 'Min $1 · Max $100'}`],
    [`ödemesi`, `{t ? t('games.payment') || 'ödemesi' : 'ödemesi'}`],
    [`Cüzdan:`, `{t ? t('games.walletLabel') : 'Cüzdan:'}`],
    [`'Min. $1 tutarında bir coin ödemesi gereklidir.'`, `{t ? t('games.errMin1') || 'Min. $1 tutarında bir coin ödemesi gereklidir.' : 'Min. $1 tutarında bir coin ödemesi gereklidir.'}`],
    [`'Maksimum limit $100\\'dır.'`, `{t ? t('games.errMax100') || 'Maksimum limit $100\\'dır.' : 'Maksimum limit $100\\'dır.'}`],
    [`Yetersiz`, `{t ? t('games.insufficient') || 'Yetersiz' : 'Yetersiz'}`],
    [`Şansın Dönüyor...`, `{t ? t('games.spinning') : 'Şansın Dönüyor...'}`],
    [`BEDAVA ÇEVİRME KULLAN (`, `{t ? t('games.useFreeSpin') : 'BEDAVA ÇEVİRME KULLAN'} (`],
    [`ÇARKIFELEĞİ ÇEVİR ($`, `{t ? t('games.spinAction') : 'ÇARKIFELEĞİ ÇEVİR'} ($`],
    [`PUANLARIN`, `{t ? t('games.yourPoints') : 'PUANLARIN'}`],
    [`ÜRETİLEN SPIN KODU`, `{t ? t('games.spinCode') : 'ÜRETİLEN SPIN KODU'}`],
    [`AKTİF YATIRIMLAR`, `{t ? t('games.activeStakes') : 'AKTİF YATIRIMLAR'}`],
    [`sözleşme çalışıyor`, `{t ? t('games.contractsRunning') : 'sözleşme çalışıyor'}`],
    [`APY HAVUZU SEÇ`, `{t ? t('games.selectApyPool') : 'APY HAVUZU SEÇ'}`],
    [`30 Gün`, `{t ? t('games.days30') : '30 Gün'}`],
    [`TUTAR (`, `{t ? t('games.amountLabel') : 'TUTAR'} (`],
    [`Tahmini günlük kazanç:`, `{t ? t('games.estDaily') : 'Tahmini günlük kazanç:'}`],
    [`İşleniyor...`, `{t ? t('games.processing') : 'İşleniyor...'}`],
    [`YATIR`, `{t ? t('games.stakeAction') : 'YATIR'}`],
    [`Ödüller manuel olarak dağıtılır. Onaylandıktan sonra <a href="https://t.me/QAI_WALLET" target="_blank" rel="noreferrer" style={{ color:"#0098ea" }}>@QAI_WALLET</a> ile iletişime geçin.`, `{t ? t('games.rewManualDesc') || '...' : 'Ödüller manuel olarak dağıtılır. Onaylandıktan sonra @QAI_WALLET ile iletişime geçin.'}`],
    [`Günlük Serin`, `{t ? t('games.dailyStreak') : 'Günlük Serin'}`],
    [`Puanlarını katlamak için her gün gel ve ödülünü al.`, `{t ? t('games.streakDesc') : 'Puanlarını katlamak için her gün gel ve ödülünü al.'}`],
    [`. Gün`, `. {t ? t('games.day') : 'Gün'}`],
    [`Seri:`, `{t ? t('games.streak') : 'Seri:'}`],
    [`gün`, `{t ? t('games.day') : 'gün'}`],
    [`Puanlar:`, `{t ? t('games.points') : 'Puanlar:'}`],
    [`✓ Bugün Alındı`, `{t ? t('games.claimedToday') : '✓ Bugün Alındı'}`],
    [`AL +`, `{t ? t('games.claimPlus') : 'AL +'}`],
    [`Puan`, `{t ? t('games.pointsStr') : 'Puan'}`],
    [`Ödülünü almak için 2500 puan biriktir.`, `{t ? t('games.tasteReqDesc') : 'Ödülünü almak için 2500 puan biriktir.'}`],
    [`TASTE TALEP ET`, `{t ? t('games.claimTaste') : 'TASTE TALEP ET'}`],
    [`TASTE talep edildi!`, `{t ? t('games.tasteClaimed') : 'TASTE talep edildi!'}`],
    [`puana daha ihtiyacın var`, `{t ? t('games.morePointsNeeded') : 'puana daha ihtiyacın var'}`],
    [`Senin!`, `{t ? t('games.isYours') : 'Senin!'}`],
    [`Ödülünü almak üzere adresini Telegram üzerinden yöneticilerimize iletmen gerekiyor.`, `{t ? t('games.telegramDesc') || '...' : 'Ödülünü almak üzere adresini Telegram üzerinden yöneticilerimize iletmen gerekiyor.'}`],
    [`'a Git'`, `t ? t('games.goTo') : 'a Git'`],
    [`Zaten Gönderdim`, `{t ? t('games.alreadySent') : 'Zaten Gönderdim'}`],
    [`Tebrikler! 🎊 Büyük ödülü vurdun. Ödül havuzunda toplanan bakiyeni almak için Telegram kanalımıza katıl ve yetkililerimize ulaş.`, `{t ? t('games.megaWinDesc') || '...' : '...'}`],
    [`'Daha sonra hatırlat'`, `{t ? t('games.remindLater') : 'Daha sonra hatırlat'}`],
    [`Yöneticilere Ulaş`, `{t ? t('games.contactAdmins') : 'Yöneticilere Ulaş'}`],
    [`'Kazandın!'`, `{t ? t('games.youWon') || 'Kazandın!' : 'Kazandın!'}`]
]);

console.log("Replacements complete.");
