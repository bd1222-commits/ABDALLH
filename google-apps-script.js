/**
 * كود Google Apps Script لحفظ الإيميلات في Google Sheets
 * 
 * يحافظ على آلية الحفظ الحالية بالكامل، مع دعم اختياري لعرض الإيميلات في لوحة الإدارة.
 */

var SPREADSHEET_ID = "1o_x6wBnAyToOyXLzo7YCxQEos7H5MmXWXF9PzpP0C58";
var ADMIN_TOKEN_HASH = "b9978a47dbfa9236f2daa173a019d29e7190f3a72400d908f0727b4e4b0ee221";

function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'getEmails') {
    return handleGetEmails(e);
  }
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleGetEmails(e) {
  try {
    var token = (e && e.parameter && e.parameter.token) ? e.parameter.token.trim() : '';
    if (!token || token !== ADMIN_TOKEN_HASH) {
      return createJsonResponse({
        success: false,
        status: 'unauthorized',
        message: 'غير مصرح'
      });
    }

    var spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    var sheet = spreadsheet.getSheets()[0];
    var data = sheet.getDataRange().getValues();
    var emails = [];

    for (var i = 1; i < data.length; i++) {
      var em = data[i][0] ? data[i][0].toString().trim() : '';
      var dt = data[i][1] ? data[i][1].toString().trim() : '';
      if (em && em.indexOf('@') !== -1) {
        emails.push({ email: em, date: dt });
      }
    }

    return createJsonResponse({
      success: true,
      emails: emails
    });
  } catch (error) {
    return createJsonResponse({
      success: false,
      status: 'error',
      message: 'خطأ: ' + error.toString()
    });
  }
}

function handleRequest(e) {
  try {
    var email = '';

    // قراءة البريد الإلكتروني من الطلب (سواء كان GET أو POST JSON أو Form)
    if (e && e.parameter && e.parameter.email) {
      email = e.parameter.email.trim().toLowerCase();
    }

    if (!email && e && e.postData && e.postData.contents) {
      var contents = e.postData.contents;
      try {
        var json = JSON.parse(contents);
        if (json && json.email) {
          email = json.email.trim().toLowerCase();
        }
      } catch (err) {
        var params = contents.split('&');
        for (var i = 0; i < params.length; i++) {
          var pair = params[i].split('=');
          if (decodeURIComponent(pair[0]).trim() === 'email') {
            email = decodeURIComponent(pair[1] || '').trim().toLowerCase();
            break;
          }
        }
      }
    }

    // التحقق من إدخال البريد
    if (!email) {
      return createJsonResponse({
        success: false,
        status: 'error',
        message: 'يرجى إدخال بريد إلكتروني صحيح'
      });
    }

    var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return createJsonResponse({
        success: false,
        status: 'error',
        message: 'صيغة البريد الإلكتروني غير صحيحة'
      });
    }

    // فتح الجدول بالـ ID الصحيح
    var spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);

    // اختيار ورقة البيانات الأولى تلقائياً بدون الاعتماد على أي اسم
    var sheet = spreadsheet.getSheets()[0];
    var data = sheet.getDataRange().getValues();

    // التحقق من عدم تسجيل البريد مسبقاً
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] && data[i][0].toString().toLowerCase().trim() === email) {
        return createJsonResponse({
          success: true,
          status: 'duplicate',
          message: 'هذا البريد مسجّل بالفعل مسبقًا'
        });
      }
    }

    // إضافة صف جديد: البريد، تاريخ التسجيل، الحالة
    var now = new Date();
    var formattedDate = Utilities.formatDate(now, 'Asia/Riyadh', 'yyyy-MM-dd HH:mm:ss');
    sheet.appendRow([email, formattedDate, 'نشط']);

    return createJsonResponse({
      success: true,
      status: 'success',
      message: 'تم حفظ البريد بنجاح في Google Sheets!'
    });

  } catch (error) {
    return createJsonResponse({
      success: false,
      status: 'error',
      message: 'خطأ: ' + error.toString()
    });
  }
}

function createJsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
