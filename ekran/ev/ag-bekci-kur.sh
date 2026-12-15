#!/bin/bash
# Ağ bekçisi: Pi'nin Wi-Fi bağlantısı koparsa kendiliğinden toparlar.
# 14–15 Aralık 2026 gecesi Pi Wi-Fi'den düştü (23.33), Home Assistant çalıştığı hâlde evin hiçbir cihazına ve sitesine ulaşamadı.
# 1) Wi-Fi güç tasarrufunu kapatır (Pi'lerde kopmaların en sık sebebi).
# 2) Her iki dakikada modeme ping atan küçük bir bekçi kurar: üç kez üst üste ulaşamazsa Wi-Fi'yi kapatıp açar;
#    yine olmazsa Pi'yi yeniden başlatır (en çok saatte bir).
set -e
sudo tee /usr/local/bin/ag-bekci >/dev/null <<'B'
#!/bin/bash
D=/var/lib/ag-bekci; mkdir -p $D
GW=$(ip route | awk '/^default/ {print $3; exit}'); GW=${GW:-192.168.1.1}
if ping -c 2 -W 3 "$GW" >/dev/null 2>&1; then echo 0 > $D/say; exit 0; fi
n=$(( $(cat $D/say 2>/dev/null || echo 0) + 1 )); echo $n > $D/say
logger -t ag-bekci "modeme ulasilamiyor ($n)"
if [ "$n" -eq 3 ]; then logger -t ag-bekci "wifi yeniden baslatiliyor"; nmcli radio wifi off; sleep 5; nmcli radio wifi on; fi
if [ "$n" -ge 6 ]; then
  son=$(cat $D/reboot 2>/dev/null || echo 0); simdi=$(date +%s)
  if [ $((simdi - son)) -gt 3600 ]; then echo $simdi > $D/reboot; echo 0 > $D/say; logger -t ag-bekci "pi yeniden baslatiliyor"; /sbin/reboot; fi
fi
B
sudo chmod +x /usr/local/bin/ag-bekci
if [ -d /etc/NetworkManager/conf.d ]; then
  printf '[connection]\nwifi.powersave = 2\n' | sudo tee /etc/NetworkManager/conf.d/guc-tasarrufu-kapali.conf >/dev/null
  sudo systemctl reload NetworkManager || true
fi
sudo iw dev wlan0 set power_save off 2>/dev/null || true
echo '*/2 * * * * root /usr/local/bin/ag-bekci' | sudo tee /etc/cron.d/ag-bekci >/dev/null
echo "Wi-Fi güç tasarrufu: $(iw dev wlan0 get power_save 2>/dev/null || echo bilinmiyor)"
echo "Son gecenin kaydı:"; journalctl -b -1 --since "2026-12-14 23:20" --until "2026-12-14 23:45" --no-pager 2>/dev/null | grep -iE "wlan|wifi|NetworkManager|disconnect|deauth|under-voltage|voltage" | tail -8 || true
echo "TAMAM"
