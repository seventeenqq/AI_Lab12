# Обертка для Teachable Machine

Браузерное приложение загружает обученную модель Teachable Machine из папки `my_model` и распознает выбранное фото по классам из `metadata.json`.

Сейчас модель содержит классы:

```text
0
4
+
```

## Запуск web-версии

```powershell
cd C:\Users\transobusq\Desktop\ii
python -m http.server 8000
```

Затем откройте `http://localhost:8000`.

## EXE-версия

Готовый файл после сборки:

```text
C:\Users\transobusq\Desktop\ii\dist\DigitRecognizer.exe
```

Если обновили модель в `my_model`, пересоберите exe:

```powershell
.\build_exe.bat
```
