
function targetA(e) {
    var xobj2;
    if (document.all) {
        xobj2 = window.event.srcElement;
    } else {
        xobj2 = e.target;
    }
    return xobj2;
}

function noImg(xobj) {
    xobj.src = "../Images/Register/user.png";
    $$(xobj).attr("noimage", "1");
}

function noempimg(xobj) {
    xobj.src = "Images/ImgCard/noempimg.png";
    $$(xobj).attr("noimage", "1");
}
/*---------- Back Button --------------*/
function onBack() {
    if (activePageName() == "") { //ชื่อ data-page
        window.location = "FirstHr.html" //ชื่อหน้า html 
    }
}

function calendarInit(xbox) {
    var A1;
    if (xbox) {
        xbox.find(".dateC")
    }
    else {
        A1 = $$(".dateC")
    }

    var A2 = [];

    for (var i = 0 ; i < A1.length; i++) {
        var myCalendar = myApp.calendar({
            input: $$(A1[i]),
            dayNamesShort: ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"],
            monthNames: ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'],
            firstDay: 0,
            // minDate: new Date(2018,8,12),
            dateFormat: "dd/mm/yyyy",

            closeOnSelect: true,
            weekendDays: [0],
            //  disabled: [new Date(2018, 8, 10), new Date(2018, 8, 19)],
            onClose: function () {
                checktime();
            }
        });
        A2.push(myCalendar);
    }
    return A2;
}

function calendarInitRang(xbox) {
    var A1;
    if (xbox) {
        xbox.find(".dateR")
    }
    else {
        A1 = $$(".dateR")
    }

    var A2 = [];

    for (var i = 0 ; i < A1.length; i++) {
        var myCalendar = myApp.calendar({
            input: $$(A1[i]),
            dayNamesShort: ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"],
            monthNames: ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'],
            firstDay: 0,
            // minDate: new Date(2018,8,12),
            dateFormat: "dd/mm/yyyy",
            closeOnSelect: false,
            rangePicker: true,
            weekendDays: [0],
            //  disabled: [new Date(2018, 8, 10), new Date(2018, 8, 19)],
            onClose: function () {
                checktime();
            }
        });
      
        A2.push(myCalendar);
        
    }
    return A2;
}

function checktime() {
   alert("คุณต้องสร้าง FunctionTime ใน Page ก่อน")
}

function formPost(xform) {
    var A1 = xform.find("input[name],textarea[name],select[name]");
    var x1 = "";
    for (var i = 0 ; i < A1.length; i++) {
        if (x1 != "") {
            x1 += "&"
        }
        var xobj2 = $$(A1[i]);
        x1 += xobj2.attr("name") + "=" + encodeURIComponent(xobj2.val());
    }
    return x1;
}


function showToast(mess) {
    $(".toast").remove();
    var xobj2 = $("<div class='toast' style='display:none' onclick='closeToast(this);'>" + mess + "</div>");
    $("body").append(xobj2);
    xobj2.fadeIn();
    window.setTimeout(function () {
        xobj2.fadeOut(400, function () {
            xobj2.remove();
        });
    }, 3000);
}

function closeToast(xobj) {
    var xobj2 = $(xobj);
    xobj2.fadeOut(300, function () {
        xobj2.remove();
    });

}




