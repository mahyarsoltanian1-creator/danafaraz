# قالب‌های ایمیل داناافراز

این متن‌ها را در داشبورد سرویس حساب کاربری، بخش Authentication → Email Templates قرار بده. متن‌ها فارسی و با نام داناافراز هستند؛ کاربر نیازی به شناخت سرویس زیرساختی ندارد.

## ۱. Confirm signup

**Subject**

`ایمیل خود را برای فعال‌سازی حساب داناافراز تأیید کنید`

**Body (HTML)**

```html
<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>تأیید ایمیل داناافراز</title>
</head>
<body style="margin:0;padding:32px 12px;background:#f2f8fc;font-family:Tahoma,Arial,sans-serif;direction:rtl;color:#183247;">
  <div style="max-width:560px;margin:0 auto;padding:30px 24px;background:#ffffff;border:1px solid #dceaf3;border-radius:20px;">
    <div style="font-size:13px;font-weight:bold;color:#0284c7;margin-bottom:18px;">داناافراز | محیط یادگیری دانش‌آموزان</div>
    <h1 style="font-size:22px;line-height:1.8;margin:0 0 14px;">ایمیلت را تأیید کن</h1>
    <p style="font-size:14px;line-height:2.2;margin:0 0 14px;">سلام!</p>
    <p style="font-size:14px;line-height:2.2;margin:0 0 22px;">برای فعال‌کردن حساب داناافراز و دسترسی به امکانات کامل، دکمهٔ زیر را انتخاب کن.</p>
    <p style="margin:0 0 24px;">
      <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:13px 22px;border-radius:12px;background:#0284c7;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;">تأیید ایمیل و فعال‌سازی حساب</a>
    </p>
    <p style="font-size:12px;line-height:2.1;color:#607789;margin:0 0 10px;">اگر دکمه باز نشد، پیوند موجود در همین پیام را در مرورگر باز کن.</p>
    <p style="font-size:12px;line-height:2.1;color:#607789;margin:0;">اگر این درخواست از طرف تو نبوده است، این پیام را نادیده بگیر؛ حسابی با این نشانی فعال نخواهد شد.</p>
    <hr style="border:0;border-top:1px solid #e5eef4;margin:24px 0 16px;">
    <p style="font-size:11px;color:#8093a1;margin:0;">این پیام به‌صورت خودکار از طرف داناافراز ارسال شده است.</p>
  </div>
</body>
</html>
```

## ۲. Change email address

این قالب برای کاربری است که ابتدا بدون ایمیل وارد شده و بعداً می‌خواهد همان حساب را با ایمیل دائمی کند.

**Subject**

`ایمیل حساب داناافراز را تأیید کن`

**Body (HTML)**

```html
<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>تأیید ایمیل حساب داناافراز</title>
</head>
<body style="margin:0;padding:32px 12px;background:#f2f8fc;font-family:Tahoma,Arial,sans-serif;direction:rtl;color:#183247;">
  <div style="max-width:560px;margin:0 auto;padding:30px 24px;background:#ffffff;border:1px solid #dceaf3;border-radius:20px;">
    <div style="font-size:13px;font-weight:bold;color:#0284c7;margin-bottom:18px;">داناافراز | محیط یادگیری دانش‌آموزان</div>
    <h1 style="font-size:22px;line-height:1.8;margin:0 0 14px;">حسابت را دائمی کن</h1>
    <p style="font-size:14px;line-height:2.2;margin:0 0 14px;">سلام!</p>
    <p style="font-size:14px;line-height:2.2;margin:0 0 12px;">درخواست ثبت این ایمیل برای حساب داناافرازت دریافت شد:</p>
    <p style="direction:ltr;text-align:right;font-size:14px;font-weight:bold;color:#0369a1;margin:0 0 22px;">{{ .NewEmail }}</p>
    <p style="font-size:14px;line-height:2.2;margin:0 0 22px;">با تأیید این نشانی، حساب محدودت به حساب دائمی تبدیل می‌شود و سابقهٔ فعلی مطالعه و یادداشت‌هایت حفظ خواهد شد.</p>
    <p style="margin:0 0 24px;">
      <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:13px 22px;border-radius:12px;background:#0284c7;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;">تأیید ایمیل و حفظ حساب</a>
    </p>
    <p style="font-size:12px;line-height:2.1;color:#607789;margin:0 0 10px;">برای حفظ حساب فعلی، پیوند را در همان مرورگری باز کن که از آن وارد داناافراز شده‌ای.</p>
    <p style="font-size:12px;line-height:2.1;color:#607789;margin:0;">اگر این درخواست را ثبت نکرده‌ای، پیام را نادیده بگیر.</p>
    <hr style="border:0;border-top:1px solid #e5eef4;margin:24px 0 16px;">
    <p style="font-size:11px;color:#8093a1;margin:0;">این پیام به‌صورت خودکار از طرف داناافراز ارسال شده است.</p>
  </div>
</body>
</html>
```

**یادآوری:** متغیر `{{ .ConfirmationURL }}` باید بدون تغییر باقی بماند؛ این پیوند اختصاصی و امن تأیید است. پس از قراردادن قالب‌ها، یک حساب آزمایشی بساز و هر دو مسیر را با نشانی آزمایشی بررسی کن.
