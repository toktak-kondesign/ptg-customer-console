var GHost = "";
var dateTHPTG = new Date()
//var GHost = "http://192.168.103.152";
//var GHost = "http://192.168.8.123";
//var GHost = "http://localhost:25025";
var GApp = false;
var GAndroid = true;
var GiOS = false;
var GTitle = "PTG";
var Simages = "https://www.ptg.co.th";
//var Simages = "http://www.ptg.co.th";
//var Simages2 = "http://192.168.103.152";
//--------------------------- FW7 V1
var GLoading = "<div class='loading'></div>";


var $$;
var myApp;
var vM;
var mainView;
if (typeof Dom7 == "function") {
    $$ = Dom7;

    myApp = new Framework7({
        cache: false,
        modalTitle: "PTG",
        //swipePanel: 'left',
        pushState: false,
        tapHold: true
    });
    vM = $$(".view-main");

    if (vM.length > 0) {

        mainView = myApp.addView('.view-main', {
            domCache: true,
            dynamicNavbar: false
        });
    }
}

if (GApp) {
    document.addEventListener('deviceReady', deviceReady, false);
}
//const THDMYHM = date.toLocaleDateString('th-TH', {
//    year: 'numeric',
//    month: 'short',
//    day: 'numeric',
//    hour: 'numeric',
//    minute: 'numeric',
//})
function deviceReady() {
    if (GAndroid) {
        document.addEventListener("backbutton", function (event) {
            if (activePageName() == "index") {
                myApp.confirm("ยืนยันการออกจากโปรแกรม",function() {
                    event.preventDefault();
                    navigator.app.exitApp();
                });
                return false;
            } else {
                mainView.router.back();
            }
        }, false);
    }
}


function GNotify(x) {
        myApp.addNotification({
        title: "<span class='logo1'></span>",
        message: x,
        hold:3000

    });
}

function qrystring(name, url) {
    if (!url) url = window.location.href;
    name = name.replace(/[\[\]]/g, "\\$&");
    var regex = new RegExp("[?&]" + name + "(=([^&#]*)|&|#|$)"),
        results = regex.exec(url);
    if (!results) return null;
    if (!results[2]) return '';
    return decodeURIComponent(results[2].replace(/\+/g, " "));
}
var THDMYHM = dateTHPTG.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
})
//------------------------------- Function ติดต่อฝั่ง Server

//function GAjax(url, fnSuccess, xobj, postData, backJSON) {
//    if (xobj != undefined) {
//        if ($$(xobj).attr("locked") == "1") {
//            return;
//        }
//    }
//    var iback = "text";
//    if (backJSON == "json") {
//        iback = "json";
//    }
//    var imethod = 'GET';

//    if (postData == undefined) {
//        postData = "";
//    } else {
//        if (postData == null) {
//            postData = "";
//        } else {
//            imethod = 'POST';
//        }
//    }
//    if (xobj != undefined) {
//        $$(xobj).attr("locked", "1");
//    }
//    $$.ajax({
//        cache: false,
//        url: GHost + url,
//        timeout: 5000,
//        method: imethod,
//        data: postData,
//        dataType: iback,
//        success: function (data, status, xhr) {
//            if (fnSuccess != null) {
//                fnSuccess(data);
//            }
//            if (xobj != undefined) {
//                $$(xobj).attr("locked", "0");
//            }
//        },
//        error: function (xhr, status) {
//            var xerror = "";

//            switch (status + "") {
//                case "timeout":
//                    xerror = 'กรุณาตรวจสอบการเชื่อมต่อ Intenet';
//                    break;
//                case "404":
//                    xerror = "ค้นไม่พบ link url นี้ กรุณารายงานฝ่าย support";
//                    break;
//                default:
//                    xerror = status;
//            };
//            GNotify(xerror);
//            if (xobj != undefined) {
//                $$(xobj).attr("locked", "0");
//            }
//        }
//    });
//}

function GAjax(url, fnSuccess, xobj, postData, backJSON, xtimeout) {

    if (!xtimeout) {
        xtimeout = 10000;
    }

    if (xobj) {
        if ($$(xobj).attr("locked") == "1") {
            return;
        }
    }
    var iback = "text";
    if (backJSON == "json") {
        iback = "json";
    }
    var imethod = 'GET';

    if (postData == undefined) {
        postData = "";
    } else {
        if (postData == null) {
            postData = "";
        } else {
            imethod = 'POST';
        }
    }
    if (xobj) {
        $$(xobj).attr("locked", "1");
    }

    $$.ajax({
        cache: false,
        url: GHost + url,
        timeout: xtimeout,
        method: imethod,
        data: postData,
        dataType: iback,

        success: function (data, status, xhr) {
            if (fnSuccess != null) {
                fnSuccess(data);
            }

            if (xobj) {
                $$(xobj).attr("locked", "0");
            }
        },
        error: function (xhr, status) {
            var xerror = "";
            var xclass = "";
            switch (status + "") {
                case "timeout":
                    xclass = "error1"
                    xerror = "กรุณาตรวจสอบการเชื่อมต่อ Intenet"
                    break;

                case "404":
                    xclass = "error2"
                    xerror = "ค้นไม่พบ link url"
                    //xerror = "ค้นไม่พบ link url นี้ กรุณารายงานฝ่าย support"
                    break;
                case "0":
                    xclass = "error3"
                    xerror = "Not connect. Verify Network."
                    //xerror = "Not connect. Verify Network. " + this.url; //ใช้สำหรับ test เท่านั้น เพราะถ้าต่อ this.url ออกไป อาจจะโดนแฮกได้
                    //xerror = "กรุณาปิดแอพ แล้วเข้าใช้งานใหม่อีกครั้ง";
                    break;
                case "500":
                    xclass = "error4"
                    xerror = "Internal Server Error [500]"
                    break;
                case "parsererror":
                    xclass = "error5"
                    xerror = "Requested JSON parse failed."
                    break;
                default:
                    xclass = "error6"
                    xerror = status;
            };

            showToast(xerror);

            if (xobj) {
                $$(xobj).attr("locked", "0");
            }

        }
    });
}
function activePageName() {
    return myApp.getCurrentView().activePage.name;
}

//------------------------------------ ค้นหาข้อมูล
//function popupSearch(xid, url, ititle, xWhere) {
   
//    if (ititle == undefined) {
//        ititle = $$(xid).find(".item-title").html();
//    }

//    if (xWhere == undefined || xWhere == '') {
//        xWhere = '';
//    }
//    var iautocomplete = myApp.autocomplete({
//        openIn: 'popup', //open in page
//        opener: $$(xid), //link that opens autocomplete
//        multiple: false, //allow multiple values
//        valueProperty: 'id', //object's "value" property name
//        textProperty: 'name', //object's "text" property name
//        limit: 100,
//        preloader: true, //enable preloader
//        backOnSelect: true,
//        requestSourceOnOpen: true,
//        notFoundText: "<div style='color:red;'>ค้นไม่พบข้อมูล</div>",
//        autoFocus: true,
//        pageTitle: ititle,
//        source: function (autocomplete, query, render) {
//            var results = [];

//            // Show Preloader
//            autocomplete.showPreloader();
//            // Do Ajax request to Autocomplete data

//            GAjax(url + "?search=" + encodeURIComponent(query) + xWhere, function (data) {
//                autocomplete.hidePreloader();
//                render(data.DT);
//            }, null, null, "json");

//        },
//        onChange: function (autocomplete, value) {
//            var itemText = [],
//                inputValue = [];
//            for (var i = 0; i < value.length; i++) {
//                itemText.push(value[i].name);
//                inputValue.push(value[i].id);
//            }
//            // Add item text value to item-after
//            $$(xid).find('.item-after').text(itemText.join(', '));
//            // Add item value to input value
//            $$(xid).find('input').val(inputValue.join(', '));
//        }
//    });
//    return iautocomplete;
//}
function popupSearch(xid, url, ititle, dochange) {
    var qstring = "";
    if (ititle == undefined) {
        ititle = $$(xid).find(".item-title").html();
    }
    var iautocomplete = myApp.autocomplete({
        openIn: 'popup', //open in page
        opener: $$(xid), //link that opens autocomplete
        multiple: false, //allow multiple values
        valueProperty: 'id', //object's "value" property name
        textProperty: 'name', //object's "text" property name
        limit: 100,
        preloader: true, //enable preloader
        backOnSelect: true,
        requestSourceOnOpen: true,
        notFoundText: "<div style='color:red;'>ค้นไม่พบข้อมูล</div>",
        autoFocus: true,
        pageTitle: ititle,
        source: function (autocomplete, query, render) {

            var results = [];

            // Show Preloader
            autocomplete.showPreloader();
            // Do Ajax request to Autocomplete data
            //alert($$(xid).data("xkey"));
            if ($$(xid).data("xkey") != null) {
                qstring = $$(xid).data("xkey");
            }
            var url2 = url + "?search=" + encodeURIComponent(query) + qstring;
            GAjax(url2, function (data) {
                autocomplete.hidePreloader();
                render(data.DT);
            }, null, null, "json");

        },
        onChange: function (autocomplete, value) {
            var itemText = [],
                inputValue = [];
            for (var i = 0; i < value.length; i++) {
                itemText.push(value[i].name);
                inputValue.push(value[i].id);
            }
            // Add item text value to item-after
            $$(xid).find('.item-after').text(itemText.join(', '));
            // Add item value to input value
            $$(xid).find('input').val(inputValue.join(', '));
            if (dochange) {
                dochange(inputValue, itemText);
            }
        }
    });
    return iautocomplete;
}
function keyA(e) {
    var xkey2;
    if (document.all) {
        xkey2 = window.event.keyCode;
    } else {
        xkey2 = e.which;
    }
    return xkey2;
}
//function popupSearch1(xobj, e, url) {
//    var xkey = keyA(e);
//    if (xkey == 27) {
//        win1Hide();
//        return false;
//    }

//    if (xkey == 40 && liSelect != null) {
//        var li2 = liSelect.next();
//        if (li2.length > 0) {
//            liSelect.removeClass("active");
//            liSelect = li2;
//            liSelect.addClass("active");
//            var h1 = $("#win1").height();
//            var iwin1 = $("#win1").get(0);
//            var t1 = liSelect.get(0).offsetTop + liSelect.get(0).offsetHeight;
//            if (t1 > h1) {
//                iwin1.scrollTop = t1 - h1;
//            } else {
//                iwin1.scrollTop = 0;
//            }

//        }
//        return false;
//    }

//    if (xkey == 38 && liSelect != null) {
//        var li2 = liSelect.prev();
//        if (li2.length > 0) {
//            liSelect.removeClass("active");
//            liSelect = li2;
//            liSelect.addClass("active");
//            var t1 = liSelect.get(0).offsetTop;
//            var iwin1 = $("#win1").get(0);
//            if (t1 < iwin1.scrollTop) {
//                iwin1.scrollTop = t1;
//            }
//        }
//        return false;
//    }

//    if (xkey != 13) {
//        var pos1 = $(xobj).offset();
//        var iwin1 = $("#win1");
//        iwin1.css({ left: pos1.left, top: pos1.top + xobj.offsetHeight }).show();
//        $.get(url + "?psearch=" + encodeURIComponent(xobj.value), function (data) {
//            liSelect = null;
//            var ul1 = $("#ulwin1")
//            ul1.html(data);
//            var A1 = ul1.find("li:first-child");
//            $("#win1").get(0).scrollTop = 0;
//            if (A1.length > 0) {
//                activeTextBox = $(xobj);
//                liSelect = A1;
//                liSelect.addClass("active");
//            }
//        });
//    }
//    if (xkey == 13) {
//        ulwin1Select();
//    }
//    return true;
//}
//function win1Hide() {
//    window.setTimeout(function () { $("#win1").hide(); activeTextBox = null; liSelect = null; }, 200);
//}

//function popupSearch2(xid, url, ititle, dochange, xWhere) {

//    var qstring = "";
//    if (ititle == undefined) {
//        ititle = $$(xid).find(".item-title").html();
//    }
//    var iautocomplete = myApp.autocomplete({
//        openIn: 'popup', //open in page
//        opener: $$(xid), //link that opens autocomplete
//        multiple: false, //allow multiple values
//        valueProperty: 'id', //object's "value" property name
//        textProperty: 'name', //object's "text" property name
//        limit: 100,
//        preloader: true, //enable preloader
//        backOnSelect: true,
//        requestSourceOnOpen: true,
//        notFoundText: "<div style='color:red;'>ค้นไม่พบข้อมูล</div>",
//        autoFocus: true,
//        pageTitle: ititle,
//        source: function (autocomplete, query, render) {

//            var results = [];

//            // Show Preloader
//            autocomplete.showPreloader();
//            // Do Ajax request to Autocomplete data
//            //alert($$(xid).data("xkey"));
//            if ($$(xid).data("xkey") != null) {
//                qstring = encodeURIComponent($$(xid).data("xkey"));
//            }

//            if (xWhere == undefined) {
//                xWhere = "";
//            }
//            var url2 = url + "?search=" + encodeURIComponent(query) + xWhere + qstring;
//            //alert(url2);
//            GAjax(url2, function (data) {
//                if (data.ErrorID < 0) {
//                    autocomplete.hidePreloader();
//                    render([]);
//                    alertA(data.ErrorMessage);
//                } else {
//                    autocomplete.hidePreloader();
//                    render(data.DT);
//                }

//            }, null, null, "json");

//        },
//        onChange: function (autocomplete, value) {
//            var itemText = [],
//                inputValue = [];
//            for (var i = 0; i < value.length; i++) {
//                itemText.push(value[i].name);
//                inputValue.push(value[i].id);
//            }
//            // Add item text value to item-after
//            $$(xid).find('.item-after').text(itemText.join(', '));
//            // Add item value to input value
//            $$(xid).find('input').val(inputValue.join(', '));
//            if (dochange) {
//                dochange(inputValue, itemText);
//            }
//        }
//    });
//    return iautocomplete;
//}
////------------------------ วัน เดือน ปี
///*-------------- ฝั่ง WEB2013 -------------------*/
//function popupSearch3(xid, url, ititle, dochange) {

//    var qstring = "";
//    if (ititle == undefined) {
//        ititle = $$(xid).find(".item-title").html();
//    }
//    var iautocomplete = myApp.autocomplete({
//        openIn: 'popup', //open in page
//        opener: $$(xid), //link that opens autocomplete
//        multiple: false, //allow multiple values
//        valueProperty: 'id', //object's "value" property name
//        textProperty: 'name', //object's "text" property name
//        limit: 100,
//        preloader: true, //enable preloader
//        backOnSelect: true,
//        requestSourceOnOpen: true,
//        notFoundText: "<div style='color:red;'>ค้นไม่พบข้อมูล</div>",
//        autoFocus: true,
//        pageTitle: ititle,
//        source: function (autocomplete, query, render) {

//            var results = [];

//            // Show Preloader
//            autocomplete.showPreloader();
//            // Do Ajax request to Autocomplete data
//            //alert($$(xid).data("xkey"));
//            if ($$(xid).data("xkey") != null) {
//                qstring = $$(xid).data("xkey");
//            }
//            var url2 = url + "?search=" + encodeURIComponent(query) + qstring;
//            GAjax(url2, function (data) {
//                autocomplete.hidePreloader();
//                if (data.DT == null) {
//                    data.DT = [];
//                }
//                render(data.DT);
//            }, null, null, "json");

//        },
//        onChange: function (autocomplete, value) {
//            var itemText = [],
//                inputValue = [];
//            for (var i = 0; i < value.length; i++) {
//                itemText.push(value[i].name);
//                inputValue.push(value[i].id);
//            }
//            // Add item text value to item-after
//            $$(xid).find('.item-after').text(itemText.join(', '));
//            // Add item value to input value
//            $$(xid).find('input').val(inputValue.join(', '));
//            if (dochange) {
//                dochange(inputValue, itemText);
//            }
//        }
//    });
//    return iautocomplete;
//}

//function popupSearchOne(xid, url, ititle, dochange) {
//    var qstring = "";
//    if (ititle == undefined) {
//        ititle = $$(xid).find(".item-title").html();
//    }
//    var iautocomplete = myApp.autocomplete({
//        openIn: 'popup', //open in page
//        opener: $$(xid), //link that opens autocomplete
//        multiple: false, //allow multiple values
//        valueProperty: 'id', //object's "value" property name
//        textProperty: 'name', //object's "text" property name
//        //limit: 100,
//        preloader: true, //enable preloader
//        backOnSelect: true,
//        requestSourceOnOpen: true,
//        notFoundText: "<div style='color:red;'>ค้นไม่พบข้อมูล</div>",
//        autoFocus: true,
//        pageTitle: ititle,
//        source: function (autocomplete, query, render) {
//            //autocomplete.value = [];
//            var results = [];
//            if ($$(xid).data("DT") == null) {
//                autocomplete.showPreloader();
//                // Do Ajax request to Autocomplete data
//                //alert($$(xid).data("xkey"));
//                if ($$(xid).data("xkey") != null) {
//                    qstring = $$(xid).data("xkey");
//                }
//                var url2 = url + "?search=" + encodeURIComponent(query) + qstring;
//                GAjax(url2, function (data) {
//                    autocomplete.hidePreloader();
//                    $$(xid).data("DT", data.DT);
//                    render(data.DT);
//                }, null, null, "json");
//            } else {
//                render($$(xid).data("DT"));
//            }
//        },
//        onChange: function (autocomplete, value) {
//            var itemText = [],
//                inputValue = [];
//            for (var i = 0; i < value.length; i++) {
//                itemText.push(value[i].name);
//                inputValue.push(value[i].id);
//            }
//            // Add item text value to item-after
//            $$(xid).find('.item-after').text(itemText.join('|'));
//            // Add item value to input value
//            $$(xid).find('input').val(inputValue.join('|'));
//            $$(xid).find('input.xname').val(itemText.join('|'));
//            if (dochange) {
//                dochange(inputValue, itemText);
//            }
//        }
//    });
//    return iautocomplete;
//}
/*--------------------------------------------*/

function browserWidth() {
    var w = window.innerWidth || document.documentElement.clientWidth || document.getElementsByTagName('body')[0].clientWidth;
    return w;
}

function browserHeight() {
    var h = window.innerHeight || document.documentElement.clientHeight || document.getElementsByTagName('body')[0].clientHeight;
    return h;
}

function fw7Obj(x) {
    var A1;
    if (typeof x == "string") {
        A1 = $$(x);
    } else {
        A1 = x;
    }
    return A1;
}

function boxFind(xclass, ibox) {
    var A1;
    if (ibox == undefined) {
        A1 = $$(xclass);
    } else {
        var Box1 = fw7Obj(ibox);
        A1 = Box1.find(xclass);
    }
    return A1;
}

function fw7Date(ibox) {
    var A1 = boxFind(".date", ibox);

    var A2 = [];
    for (var i = 0; i < A1.length; i++) {
        var xobj = A1[i];

        var b1 = myApp.calendar({
            input: xobj,
            dateFormat: "dd/mm/yyyy",
            firstDay: 0,
            monthNames: ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"],
            dayNamesShort: ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"],
            closeOnSelect: true
        });
        A2.push(b1);
    }
    return A2;
}
//datepicker
//function fw7Date2(ibox) {
//    var A1 = boxFind(".dateC", ibox);
//    var A2 = [];
//    for (var i = 0; i < A1.length; i++) {
//        var xobj = A1[i];
//        var xid = nullA($$(xobj).attr("id")); //ต้องมี id เสมอ
//        if (xid == "") { //ตั้ง id ให้อัตโนมัติ ตามชื่อ name ที่ตั้งเอาไว้
//            var xname = nullA($$(xobj).attr("name"))
//            if (xname != "") {
//                xid = xname;
//                $$(xobj).attr("id", xid);
//            }
//        }
//        if (xid != "") {
//            var b1 = myApp.calendar({
//                input: "#" + xid,
//                dateFormat: "dd/mm/yyyy",
//                firstDay: 0,
//                monthNames: ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"],
//                dayNamesShort: ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"],
//                closeOnSelect: true
//            });
//            A2.push(b1);
//        }
//    }
//    return A2;
//}

function fw7Date2(ibox) {
    var A1 = boxFind(".dateC", ibox);
    var A2 = [];
    for (var i = 0; i < A1.length; i++) {
        var xobj = A1[i];
        var xid = nullA($$(xobj).attr("id")); //ต้องมี id เสมอ
        if (xid == "") { //ตั้ง id ให้อัตโนมัติ ตามชื่อ name ที่ตั้งเอาไว้
            var xname = nullA($$(xobj).attr("name"))
            if (xname != "") {
                xid = xname;
                $$(xobj).attr("id", xid);
            }
        }
        if (xid != "") {
            var b1 = myApp.calendar({
                input: "#" + xid,
                dateFormat: "dd/mm/yyyy",
                firstDay: 0,
                monthNames: ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"],
                dayNamesShort: ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"],
                closeOnSelect: true
            });
            A2.push(b1);
        }
    }
    return A2;
}

function nullA(x) {
    if (x == undefined) {
        return "";
    }
    if (x == null) {
        return "";
    }
    return x;
}
function nullB(x, idefault) {
    var x2 = idefault;
    if (x == null) {
        x = "";
    }
    if (x != "") {
        x2 = x;
    }
    return x2;
}

function alertA(x, xTitle, fnCallBack) {
    if (nullA(xTitle) == "") {
        xTitle = GTitle;
    }
    if (GApp) {
        navigator.notification.alert(x, fnCallBack, xTitle, "OK");
    } else {
        myApp.alert(x, xTitle, fnCallBack);
    }

}

//--------------------------------- ไว้เช็คข้อมูล 
function defaultPost(more1) { //more1 = ค่า LocalStorage ที่จะส่งเพิ่มเข้าไป
    var x = "";
    var A2 = [];
    if (more1) {
        A2 = more1.split(",");
    }
    var A1 = ["unicode", "tokenPTG", "typeuser", "custname", "custIDMaster"];
    if (A2.length > 0) {
        for (var i = 0; i < A2.length; i++) {

        }
    }
    for (var i = 0; i < A1.length; i++) {
        if (localStorage.getItem(A1[i]) != null) {
            if (x != "") {
                x += "&";
            }
            x += A1[i] + "=" + encodeURIComponent(localStorage.getItem(A1[i]));
        }
    }
    return x;
}

//------------------------------------- Menu ด้านซ้าย

function menuLeftClick(xobj, e) {
    var xobj2 = $(e.target);
    if (xobj2.is("li")) {
        var next1 = xobj2.next();
        if (next1.length > 0) {
            if (next1.is('ul')) {
                next1.slideToggle();
            }
        }
    }
}

//----------------------------- ไว้สั่งให้ Page like ไปหน้าอื่น
function goPage(x) {
    mainView.router.load({ pageName: x });
}

//-------------------------------------- ไว้สั่งให้ Page like ไปหน้า ก่อนหน้า
function goBack() {
    mainView.router.back();
}

function getQString(name) {
    var url = window.location.href;
    name = name.replace(/[\[\]]/g, "\\$&");
    var regex = new RegExp("[?&]" + name + "(=([^&#]*)|&|#|$)"),
        results = regex.exec(url);
    if (!results) return '';
    if (!results[2]) return '';
    return decodeURIComponent(results[2].replace(/\+/g, " "));
}

function getQStringX(name) {
    var url = window.location.href;
    name = name.replace(/[\[\]]/g, "\\$&");
    var regex = new RegExp("[?&]" + name + "(=([^&#]*)|&|#|$)"),
        results = regex.exec(url);
    if (!results) return '';
    if (!results[2]) return '';
    return decodeURIComponent(results[2]);
}

//--------------------------------------------- ล็อคตัวเลข บนเว็บ
function lockInt(xobj, e) {
    var xkey2;
    if (document.all) {
        xkey2 = window.event.keyCode;
    } else {
        xkey2 = e.which;
    }


    if ((xkey2 >= 48 && xkey2 <= 57) || xkey2 == 8) {
        return true;
    } else {
        return false;
    }

}

function popupSearch2(xid, url, ititle, dochange, xWhere) {

    var qstring = "";
    if (ititle == undefined) {
        ititle = $$(xid).find(".item-title").html();
    }
    var iautocomplete = myApp.autocomplete({
        openIn: 'popup', //open in page
        opener: $$(xid), //link that opens autocomplete
        multiple: false, //allow multiple values
        valueProperty: 'id', //object's "value" property name
        textProperty: 'name', //object's "text" property name
        limit: 100,
        preloader: true, //enable preloader
        backOnSelect: true,
        requestSourceOnOpen: true,
        notFoundText: "<div style='color:red;'>ค้นไม่พบข้อมูล</div>",
        autoFocus: true,
        pageTitle: ititle,
        source: function (autocomplete, query, render) {

            var results = [];

            // Show Preloader
            autocomplete.showPreloader();
            // Do Ajax request to Autocomplete data
            //alert($$(xid).data("xkey"));
            if ($$(xid).data("xkey") != null) {
                qstring = encodeURIComponent($$(xid).data("xkey"));
            }

            if (xWhere == undefined) {
                xWhere = "";
            }
            var url2 = url + "?search=" + encodeURIComponent(query) + xWhere + qstring;
            //alert(url2);
            GAjax(url2, function (data) {
                console.log(data);
                if (data.ErrorID < 0) {
                    autocomplete.hidePreloader();
                    render([]);
                    alertA(data.ErrorMessage);
                } else {
                    autocomplete.hidePreloader();
                    render(data.DT);
                }

            }, null, null, "json");

        },
        onChange: function (autocomplete, value) {
            var itemText = [],
                inputValue = [];
            for (var i = 0; i < value.length; i++) {
                itemText.push(value[i].name);
                inputValue.push(value[i].id);
            }
            // Add item text value to item-after
            $$(xid).find('.item-after').text(itemText.join(', '));
            // Add item value to input value
            $$(xid).find('input').val(inputValue.join(', '));
            if (dochange) {
                dochange(inputValue, itemText);
            }
        }
    });
    return iautocomplete;
}
//------------------------ วัน เดือน ปี
/*-------------- ฝั่ง WEB2013 -------------------*/
function popupSearch3(xid, url, ititle, dochange) {

    var qstring = "";
    if (ititle == undefined) {
        ititle = $$(xid).find(".item-title").html();
    }
    var iautocomplete = myApp.autocomplete({
        openIn: 'popup', //open in page
        opener: $$(xid), //link that opens autocomplete
        multiple: false, //allow multiple values
        valueProperty: 'id', //object's "value" property name
        textProperty: 'name', //object's "text" property name
        limit: 100,
        preloader: true, //enable preloader
        backOnSelect: true,
        requestSourceOnOpen: true,
        notFoundText: "<div style='color:red;'>ค้นไม่พบข้อมูล</div>",
        autoFocus: true,
        pageTitle: ititle,
        source: function (autocomplete, query, render) {

            var results = [];

            // Show Preloader
            autocomplete.showPreloader();
            // Do Ajax request to Autocomplete data
            //alert($$(xid).data("xkey"));
            if ($$(xid).data("xkey") != null) {
                qstring = $$(xid).data("xkey");
            }
            var url2 = url + "?search=" + encodeURIComponent(query) + qstring;
            GAjax(url2, function (data) {
                autocomplete.hidePreloader();
                if (data.DT == null) {
                    data.DT = [];
                }
                render(data.DT);
            }, null, null, "json");

        },
        onChange: function (autocomplete, value) {
            var itemText = [],
                inputValue = [];
            for (var i = 0; i < value.length; i++) {
                itemText.push(value[i].name);
                inputValue.push(value[i].id);
            }
            // Add item text value to item-after
            $$(xid).find('.item-after').text(itemText.join(', '));
            // Add item value to input value
            $$(xid).find('input').val(inputValue.join(', '));
            if (dochange) {
                dochange(inputValue, itemText);
            }
        }
    });
    return iautocomplete;
}
/*--------------------------------------------*/

function lockDbl(xobj, e) {
    var xkey2;

    if (document.all) {
        xkey2 = window.event.keyCode;
    } else {
        xkey2 = e.which;
    }

    if (xkey2 == 46) {
        var idec = 2;
        if ($(xobj).attr("decimal") != undefined) {
            idec = valA($(xobj).attr("decimal"));
        }
        if (idec > 0) {
            if (xobj.value.indexOf(".") > 0) {
                return false;
            } else {
                return true;
            }
        } else {
            return false;
        }
    }

    if (xkey2 == 45) {
        if ($(xobj2).hasClass("minus")) {
            if (xobj.value.indexOf("-") > 0) {
                return false;
            } else {
                return true;
            }
        } else {
            return false;
        }
    }

    if ((xkey2 >= 48 && xkey2 <= 57) || xkey2 == 8) {
        return true;
    } else {
        return false;
    }

}
function imgError(xobj, e) {
    var xobj2 = $(e.target).parent();
    xobj2.html("<img class='w100' src=\"/Images/PTGWeb/no image.png\" />");
}
function lockInt(xobj, e) {
    var xkey2;
    if (document.all) {
        xkey2 = window.event.keyCode;
    } else {
        xkey2 = e.which;
    }

    if ((xkey2 >= 48 && xkey2 <= 57) || xkey2 == 8) {
        return true;
    } else {
        return false;
    }
}

function targetA(e) {
    var xobj2;
    if (document.all) {
        xobj2 = window.event.srcElement;
    } else {
        xobj2 = e.target;
    }
    return xobj2;
}

function lockDouble(xobj, e) {
    var xkey2;
    if (document.all) {
        xkey2 = window.event.keyCode;
    } else {
        xkey2 = e.which;
    }
    if (xkey2 == 46) {
        var x2 = xobj.value;
        if (x2.indexOf(".") >= 0) {
            return false;
        } else {
            return true;
        }
    }
    if ((xkey2 >= 48 && xkey2 <= 57) || xkey2 == 8) {
        return true;
    } else {
        return false;
    }
}
function dayInMonths(iyear, imonth) {
    var dayA = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    var iday = dayA[imonth];
    if (imonth == 1) {
        if (iyear % 4 == 0) {
            iday = 29;
        }
    }
    return iday;
}
function dateCheck(x) {
    var r1 = new RegExp("^\\d{2}/\\d{2}/\\d{4}$");
    var r2 = false;
    if (x.search(r1) >= 0) {
        var A1 = x.split("/");
        var d1 = valA(A1[0]);
        var m1 = valA(A1[1]);
        var y1 = valA(A1[2]);
        if (m1 <= 12 && m1 <= 12 && d1 > 0 && d1 <= dayInMonths(y1, m1 - 1) && y1 >= 1900) {
            r2 = true;
        }
    }
    return r2;
}

function numberFormat(x, decPoint) {
    if (decPoint == undefined) {
        decPoint = 2;
    }
    var x2 = valA(x).toFixed(decPoint);
    return numberComma(x2);
}

function valA(x2) {
    var x = nullA(x2) + '';
    var R1 = new RegExp(",", "gim");
    x = x.replace(R1, '');
    if (x == "") {
        return 0.00;
    } else {
        try {
            return parseFloat(x);
        } catch (ex) {
            return 0.00;
        }
    }
}

Date.prototype.addDays = function (days) {
    this.setDate(this.getDate() + parseInt(days));
    return this;
};

function cvDate(x) {
    var A1 = x.split("-");
    var date1 = null;
    try {
        date1 = new Date(parseFloat(A1[0]), parseFloat(A1[1]) - 1, parseFloat(A1[2]));
    } catch (ex) {
        date1 = null;
    }
    return date1;
}

function cvDate2(x) {
    var A1 = x.split("/");
    var date1 = null;
    try {
        date1 = new Date(parseFloat(A1[2]-543), parseFloat(A1[1]) - 1, parseFloat(A1[0]));
    } catch (ex) {
        date1 = null;
    }
    return date1;
}

function numberComma(x) {
    var parts = x.toString().split(".");
    var R1 = new RegExp("\\B(?=(\\d{3})+(?!\\d))", "gim");
    var x2 = "";
    if (parts.length > 1) {
        x2 = "." + parts[1];
    }
    return parts[0].replace(R1, ",") + x2;
}

Date.prototype.addDays = function (days) {
    this.setDate(this.getDate() + days);
    return this;
};

Date.prototype.addMonths = function (months) {
    var idate2 = this;
    var iday = idate2.getDate();

    idate2 = new Date(idate2.getFullYear(), idate2.getMonth(), 1);
    idate2.setMonth(idate2.getMonth() + months);
    var iday2 = idate2.dayInMonths();
    if (iday > iday2) {
        iday = iday2;
    }
    
    idate2 = new Date(idate2.getFullYear(), idate2.getMonth(), iday);
    return idate2;
};

Date.prototype.toTime = function () {
    if (this) {
        var h1 = this.getHours() + "";
        var m1 = this.getMinutes() + "";
        var s1 = this.getSeconds() + "";
        if (h1.length == 1) { h1 = "0" + h1; }
        if (m1.length == 1) { m1 = "0" + m1; }
        if (s1.length == 1) { s1 = "0" + s1; }
        return h1 + ":" + m1 + ":" + s1;
    } else {
        return "";
    }
}

Date.prototype.toYMD = function () {
    if (this) {
        var y1 = this.getFullYear() + "";
        var m1 = (this.getMonth() + 1) + "";
        var d1 = this.getDate() + "";
        if (m1.length == 1) { m1 = "0" + m1; }
        if (d1.length == 1) { d1 = "0" + d1; }
        return y1 + "-" + m1 + "-" + d1;
    } else {
        return "";
    }
}
Date.prototype.toDMYs = function () {
    if (this) {
        var y1 = this.getFullYear() + "";
        var m1 = (this.getMonth() + 1) + "";
        var d1 = this.getDate() + "";
        if (m1.length == 1) { m1 = "0" + m1; }
        if (d1.length == 1) { d1 = "0" + d1; }
        return d1 + "/" + m1 + "/" + y1;
    } else {
        return "";
    }
}

Date.prototype.toDMB = function () {
    if (this) {
        var y1 = (this.getFullYear() + 543) + "";
        var m1 = (this.getMonth() + 1) + "";
        var d1 = this.getDate() + "";
        if (m1.length == 1) { m1 = "0" + m1; }
        if (d1.length == 1) { d1 = "0" + d1; }
        return d1 + "/" + m1 + "/" + y1;
    } else {
        return "";
    }
}

Date.prototype.toDMBFull = function () {
    if (this) {
        var y1 = (this.getFullYear() + 543) + "";
        var m1 = this.getMonth();
        var d1 = this.getDate() + "";
        var A1 = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]
        return d1 + " " + A1[m1] + " " + y1;
    } else {
        return "";
    }

}

Date.prototype.toDMY = function () {
    if (this) {
        var y1 = this.getFullYear() + "";
        var m1 = (this.getMonth() + 1) + "";
        var d1 = this.getDate() + "";
        if (m1.length == 1) { m1 = "0" + m1; }
        if (d1.length == 1) { d1 = "0" + d1; }
        return d1 + "/" + m1 + "/" + y1;
    } else {
        return "";
    }
}

Date.prototype.monthThai = function () {
    var idate2 = this;
    var A1 = "มกราคม;กุมภาพันธ์;มีนาคม;เมษายน;พฤษภาคม;มิถุนายน;กรกฎาคม;สิงหาคม;กันยายน;ตุลาคม;พฤศจิกายน;ธันวาคม".split(";");
    return A1[idate2.getMonth()];
}

Date.prototype.monthyearThai = function () {
    return this.monthThai() + ' ' + (this.getFullYear() + 543);
}

Date.prototype.firstDate = function () {
    var firstDay = new Date(this.getFullYear(), this.getMonth(), 1);
    return firstDay;

}

Date.prototype.lastDate = function () {
    var lastDay = new Date(this.getFullYear(), this.getMonth(), this.dayInMonths());
    return lastDay;
}

Date.prototype.today = function () {
    var date1 = new Date();
    return new Date(date1.getFullYear(), date1.getMonth(), date1.getDate());
}

Date.prototype.dateonly = function () {
    return new Date(this.getFullYear(), this.getMonth(), this.getDate());
}

//------- หาจำนวนวันของแต่ละเดือน
Date.prototype.dayInMonths = function () {
    var idate1 = this;
    var iyear = idate1.getFullYear();
    var imonth = idate1.getMonth();
    var dayA = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    var iday = dayA[imonth];
    if (imonth == 1) {
        if (iyear % 4 == 0) {
            iday = 29;
        }
    }
    return iday;
}

//----------- เพิ่มใหม่ -------------  เปลียนภาษา,จำcookie,runFirstTime

function getCookie(name) {
    var v = document.cookie.match('(^|;) ?' + name + '=([^;]*)(;|$)');
    return v ? v[2] : null;
}

function setCookie(name, value, days) {
    var d = new Date;
    d.setTime(d.getTime() + 24 * 60 * 60 * 1000 * days);
    document.cookie = name + "=" + value + ";path=/;expires=" + d.toGMTString();
}

function deleteCookie(name) { setCookie(name, '', -1); }

function changeLang(index, ibox) {  //copy ไปไว้ใน js ตัวรวม
    setCookie("language", index, 10 * 365);
    var xobj3 = $("#langEN");
    if (xobj3.length > 0) {
        var parent = xobj3.closest("div");

        var A3 = parent.find(".language");
        A3.removeClass("active");
        $(A3[index]).addClass("active");
    }

    var A1;
    if (ibox) {
        A1 = ibox.find("[lang]");
        ibox.find("[langzone]").slideUp(); //สำหรับโซน html ที่ fig ไว้เลย
        ibox.find("[langzone='" + index + "']").slideDown();
    } else {
        A1 = $("[lang]");
        $("[langzone]").slideUp(); //สำหรับโซน html ที่ fig ไว้เลย
        $("[langzone='" + index + "']").slideDown();
    }
    for (var i = 0; i < A1.length; i++) {
        var xobj2 = $(A1[i]);
        var x2 = xobj2.attr("lang");
        var A2 = x2.split("|");
        var j = index;
        if (index >= A2.length) {
            j = 0;
        }

        if (xobj2.is("input") || xobj2.is("select")) {
            var ktype = xobj2.attr("type");
            if (ktype == "button") {
                xobj2.val(A2[j]);  //กรณีที่ใช้ <input type="button">
            } else {
                xobj2.attr("placeholder", A2[j]);  //กรณีที่ใช้ <input type="password">
            }

        } else {
            xobj2.html(A2[j]); //กรณีที่ใช้ <label>,<span>,<div>,<a>,<checkbox>
        }
    }
    return false; //กรณีที่ href='#' จะต้อง return false (ถ้าไม่ใส่จะทำให้คลิกแล้วจะเด้งขึ้นไปข้างบน)
}

function runFirstTime() {
    $.ajaxSetup({ cache: false });
    var xobjM = $("#PTGHeader");
    var ilang = 1;
    var ilang2 = getCookie("language");//เช็คค่าใน cookkie ก่อน ถ้าไม่เจอก็ default เป็น TH ถ้าเจอทำตามค่า cokkie
    if (ilang2 != null) {
        ilang = parseInt(ilang2);
    }
    if (xobjM.length > 0) {
       $.get(newUrl("/PTGHeader.html"), function (data) {
         //   $.get("\PTGHeader.html", function (data) {
            xobjM.html(data);
            changeLang(ilang);
        });
    } else {
        changeLang(ilang);
    }

    xobjM2 = $("#PTGFooter");
    if (xobjM2.length > 0) {
        $.get(newUrl("/PTGFooter.html"), function (data) {
            xobjM2.html(data);
            changeLang(ilang, xobjM2);
        });
    }
}

function newUrl(url) { //อ้างถึงหน้า html ที่จะดึง style,script ของหน้านั้นมาใช้ (อย่าลืม copy ไว้ใน js ตัวรวม)
    var xtime = new Date();
    if (url.indexOf("?") > 0) {
        url += "&xtime=" + xtime.getDate();
    } else {
        url += "?xtime=" + xtime.getDate();
    }
    return url;
}
function getMap() {
    $.getScript("https://maps.googleapis.com/maps/api/js?key=AIzaSyAO4ofX3V2ah7Rr1irEtkFQkQU_e8-pRak&language=th&region=TH", function () {
        initMap();
    });
}
function logout() {
    window.location = "/PTGWeb/Logout?xid=loginOut"
}
function padZero(x) {
    if (x.length == 1) {
        x = "0" + x;
    }
    return x;
}
////---------------- ค้นหาลูกค้า
function popupSearchCus1(xobj, e, url) {
    var xkey = keyA(e);

    if (xkey == 27) {
        win1Hide2();
        return false;
    }

    if (xkey == 40 && liSelect2 != null) {
        var li2 = liSelect2.next();
        if (li2.length > 0) {
            liSelect2.removeClass("active");
            liSelect2 = li2;
            liSelect2.addClass("active");
            var h1 = $("#winCus").height();
            var iwin1 = $("#winCus").get(0);
            var t1 = liSelect2.get(0).offsetTop + liSelect2.get(0).offsetHeight;
            if (t1 > h1) {
                iwin1.scrollTop = t1 - h1;
            } else {
                iwin1.scrollTop = 0;
            }

        }
        return false;
    }

    if (xkey == 38 && liSelect2 != null) {
        var li2 = liSelect2.prev();
        if (li2.length > 0) {
            liSelect2.removeClass("active");
            liSelect2 = li2;
            liSelect2.addClass("active");
            var t1 = liSelect2.get(0).offsetTop;
            var iwin1 = $("#winCus").get(0);
            if (t1 < iwin1.scrollTop) {
                iwin1.scrollTop = t1;
            }
        }
        return false;
    }

    if (xkey != 13) {
        var pos1 = $(xobj).offset();
        var iwin1 = $("#winCus");
        iwin1.css({ left: pos1.left, top: pos1.top + xobj.offsetHeight }).show();
        $.get(url + "?psearch=" + encodeURIComponent(xobj.value), function (data) {
            liSelect2 = null;
            var ul1 = $("#ulwinCus")
            ul1.html(data);
            var A1 = ul1.find("li:first-child");
            $("#winCus").get(0).scrollTop = 0;
            if (A1.length > 0) {
                activeTextBox2 = $(xobj);
                liSelect2 = A1;
                liSelect2.addClass("active");
            }
        });
    }
    if (xkey == 13) {
        ulwin2Select()
    }
    return true;
}
/*----------  Start Add Date ---------- */
//Date.prototype.addDays = function (days) {
//    this.setDate(this.getDate() + parseInt(days));
//    return this;
//};

//Date.prototype.addMonths = function (m) {
//    this.setMonth(this.getMonth() + parseInt(m));
//    return this;
//}

//Date.prototype.monthThai = function () {
//    var idate2 = this;
//    var A1 = "มกราคม;กุมภาพันธ์;มีนาคม;เมษายน;พฤษภาคม;มิถุนายน;กรกฎาคม;สิงหาคม;กันยายน;ตุลาคม;พฤศจิกายน;ธันวาคม".split(";");
//    return A1[idate2.getMonth()];
//}

//Date.prototype.monthyearThai = function () {
//    return this.monthThai() + ' ' + (this.getFullYear() + 543);
//}

//Date.prototype.firstDate = function () {
//    return this.setDate(1);
//}

//Date.prototype.lastDate = function () {
//    return this.setDate(this.dayInMonths());
//}

////Date.prototype.addMonths = function (months) {
////    var idate2 = this;
////    var iday = idate2.getDate();
////    idate2 = idate2.setDate(1);
////    idate2.setMonth(idate2.getMonth() + months);
////    var iday2 = idate2.dayInMonths();
////    if (iday > iday2) {
////        iday = iday2;
////    }
////    idate2.setDate(iday);
////    return idate2;
////};

//Date.prototype.toYMD = function () {
//    if (this) {
//        var y1 = this.getFullYear() + "";
//        var m1 = (this.getMonth() + 1) + "";
//        var d1 = this.getDate() + "";
//        if (m1.length == 1) { m1 = "0" + m1; }
//        if (d1.length == 1) { d1 = "0" + d1; }
//        return y1 + "-" + m1 + "-" + d1;
//    } else {
//        return "";
//    }

//}

//Date.prototype.toDMB = function () {
//    if (this) {
//        var y1 = (this.getFullYear() + 543) + "";
//        var m1 = (this.getMonth() + 1) + "";
//        var d1 = this.getDate() + "";
//        if (m1.length == 1) { m1 = "0" + m1; }
//        if (d1.length == 1) { d1 = "0" + d1; }
//        return d1 + "/" + m1 + "/" + y1;
//    } else {
//        return "";
//    }

//}

Date.prototype.toMB = function () {
    if (this) {
        var y1 = (this.getFullYear() + 543) + "";
        var m1 = (this.getMonth() + 1) + "";
        if (m1.length == 1) { m1 = "0" + m1 }
        return m1 + "/" + y1;
    } else {
        return "";
    }
}
Date.prototype.toYM = function () {
    if (this) {
        var y1 = this.getFullYear() + "";
        var m1 = (this.getMonth() + 1) + "";
        if (m1.length == 1) { m1 = "0" + m1 }
        return y1 + "." + m1 ;
    } else {
        return "";
    }
}
Date.prototype.toMB2 = function () {
    if (this) {
        var y1 = this.getFullYear() + "";
        var m1 = (this.getMonth() + 1) + "";
        if (m1.length == 1) { m1 = "0" + m1 }
        return m1 + "/" + y1;
    } else {
        return "";
    }
}

//Date.prototype.toDMY = function () {
//    if (this) {
//        var y1 = this.getFullYear() + "";
//        var m1 = (this.getMonth() + 1) + "";
//        var d1 = this.getDate() + "";
//        if (m1.length == 1) { m1 = "0" + m1; }
//        if (d1.length == 1) { d1 = "0" + d1; }
//        return d1 + "/" + m1 + "/" + y1;
//    } else {
//        return "";
//    }

//}

//Date.prototype.today = function () {
//    var date1 = new Date();
//    return new Date(date1.getFullYear(), date1.getMonth(), date1.getDate());
//}

//Date.prototype.dateonly = function () {
//    return new Date(this.getFullYear(), this.getMonth(), this.getDate());
//}


function cvDate(x) { //convert string ให้เป็น date
    var A1 = x.split("-");
    var date1 = null;
    try {
        date1 = new Date(parseFloat(A1[0]), parseFloat(A1[1]) - 1, parseFloat(A1[2]));
    } catch (ex) {
        date1 = null;
    }
    return date1;
}

function cvDate2(x) { //convert string ให้เป็น วัน เดือน ปี Ex. 12/12/2019
    var A1 = x.split("/");
    var date1 = null;
    try {
        if (A1.length == 3) {
            date1 = new Date(valA(A1[2]), valA(A1[1]) - 1, valA(A1[0]));
        }

    } catch (ex) {
        date1 = null;
    }
    return date1;
}

function cvDate3(x) { //convert string ให้เป็น วัน เดือน ปี Ex. 12/12/2562
    var A1 = x.split("/");
    var date1 = null;
    try {
        if (A1.length == 3) {
            date1 = new Date(valA(A1[2]) - 543, valA(A1[1]) - 1, valA(A1[0]));
        }

    } catch (ex) {
        date1 = null;
    }
    return date1;
}

function cvMonth(x) { //convert string ให้เป็น เดือน ปี Ex. 12/2562
    var A1 = x.split("/");
    var date1 = null;
    try {
        if (A1.length == 2) {
            date1 = new Date(valA(A1[1]) - 543, valA(A1[0]) - 1);
        }

    } catch (ex) {
        date1 = null;
    }
    return date1;
}

function cvMonth2(x) { //convert string ให้เป็น เดือน ปี Ex. 12/2562
    var A1 = x.split("/");
    var date1 = null;
    try {
        if (A1.length == 2) {
            date1 = new Date(valA(A1[1]) , valA(A1[0]) - 1);
        }

    } catch (ex) {
        date1 = null;
    }
    return date1;
}

var ptgProductSearch = {
    id: '',
    xobj: null,
    url: "",
    scrollPage: true,
    ipage: 0,
    recnum: 100,
    maxpage: 0,
    pre: "",
    initControl: function (xid, fnHTML) {
        var objMain = this;
        this.id = xid;
        this.xobj = $("#" + xid);
        this.xobj.addClass("divSearchC");
        this.xobj.append("<input type='text' id='inpt_search' autocomplete='off' placeholder='" + objMain.pre + "'/>")
        this.xobj.append("<div class='divSub'lockmore='0',><ul></ul><div style='clear:both;float:none;'></div></div>")
        var sub = this.xobj.find(".divSub");
        var txt = this.xobj.find("input");
        var itop = txt.get(0).offsetHeight + txt.offset().top;
        var xtime = new Date();
        //sub.css({ height: "calc(100vh - " + (itop + 60) + "px)" });
        //sub.css({ height: "80vh" });
        sub.hide();
        txt.on("keyup", function () {
            sub.show();
            var xul = objMain.xobj.find("ul");
            xul.html('<div class="Boxloading1 midle_txt"><div class="loadingio-spinner-spin-c15mfkqpq9l"> <div class="ldio-5nvjiplt1za"> <div><div></div></div> <div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div></div></div></div>')
            objMain.ipage = 0;
            objMain.maxpage = 0;
            sub.attr("lockmore", "0");
            if (objMain.scrollPage) {
                objMain.ipage = 1;
            }
            var post1 = objMain.url + "?ipage=" + objMain.ipage + "&recnum=" + objMain.recnum + "&search=" + encodeURIComponent($(this).val());
            var xtime = $(txt).data("xtime");
            if (xtime != undefined) {
                window.clearInterval(xtime);
            }
            xtime = window.setTimeout(function () {
            $.get(post1, function (data) {
                xul.html("");
                if (data.ErrorID == 0) {
                    for (i = 0 ; i < data.DT.length; i++) {
                        var rec = data.DT[i];
                        if (fnHTML) {
                            fnHTML(xul, rec)
                        }
                    }
                    objMain.maxpage = data.PageMax;
                } else {
                    xul.html("<div class='errorC'>" + data.ErrorMessage + "</div>")
                }
            });
            }, 500);
            $(txt).data("xtime", xtime);
        });
        txt.on("blur", function () {
            $("body").on("click", function (e) {
                if ($(e.target).hasClass("divSub") || $(e.target).hasClass("inpt_searchV2")) {
                    e.stopPropagation();
                } else {
                    window.setTimeout(function () {
                        sub.hide();
                    }, 10);
                }
            });
        });
        txt.on("focus", function () {
            if (txt.val() != '') {
                sub.show();
            }
        }, 100);
        if (this.scrollPage) {
            sub.on("scroll", function () {
                if (this.scrollTop > this.scrollHeight - this.offsetHeight) {
                    if (sub.attr("lockmore") == "0") {
                        sub.attr("lockmore", "1");
                        objMain.ipage = objMain.ipage + 1;
                        var xul = objMain.xobj.find("ul");
                        var post1 = objMain.url + "?ipage=" + objMain.ipage + "&recnum=" + objMain.recnum + "&search=" + encodeURIComponent(txt.val());
                        $.get(post1, function (data) {
                            if (data.ErrorID == 0) {
                                for (i = 0 ; i < data.DT.length; i++) {
                                    var rec = data.DT[i];
                                    if (fnHTML) {
                                        fnHTML(xul, rec)
                                    }
                                }
                            } else {
                                xul.append("<div class='errorC'>" + data.ErrorMessage + "</div>")
                            }
                            sub.attr("lockmore", "0");
                        }).error(function () {
                            sub.attr("lockmore", "0");
                        });
                    }
                }
            });
        }
    }
}
var ptgProductSearch2 = {
    id: '',
    xobj: null,
    url: "",
    scrollPage: true,
    ipage: 0,
    recnum: 100,
    maxpage: 0,
    pre: "",
    initControl: function (xid, fnHTML) {
        var objMain = this;
        this.id = xid;
        this.xobj = $("#" + xid);
        this.xobj.addClass("divSearchC");
        this.xobj.append("<input type='text' id='inpt_search' placeholder='" + objMain.pre + "'/>")
        this.xobj.append("<div class='divSub2'lockmore='0',><ul></ul><div style='clear:both;float:none;'></div></div>")
        var sub = this.xobj.find(".divSub");
        var txt = this.xobj.find("input");
        var itop = txt.get(0).offsetHeight + txt.offset().top;
        //sub.css({ height: "calc(100vh - " + (itop + 60) + "px)" });
        sub.css({ height: "80vh" });
        sub.hide();
        txt.on("keyup", function () {
            sub.show();
            var xul = objMain.xobj.find("ul");
            xul.html('<div class="Boxloading1 midle_txt"><div class="loadingio-spinner-spin-c15mfkqpq9l"> <div class="ldio-5nvjiplt1za"> <div><div></div></div> <div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div></div></div></div>')
            objMain.ipage = 0;
            objMain.maxpage = 0;
            sub.attr("lockmore", "0");
            if (objMain.scrollPage) {
                objMain.ipage = 1;
            }
            var post1 = objMain.url + "?ipage=" + objMain.ipage + "&recnum=" + objMain.recnum + "&search=" + encodeURIComponent($(this).val());
            $.get(post1, function (data) {
                xul.html("");
                if (data.ErrorID == 0) {
                    for (i = 0 ; i < data.DT.length; i++) {
                        var rec = data.DT[i];
                        if (fnHTML) {
                            fnHTML(xul, rec)
                        }
                    }
                    objMain.maxpage = data.PageMax;
                } else {
                    xul.html("<div class='errorC'>" + data.ErrorMessage + "</div>")
                }
            });
        });
        txt.on("blur", function () {
            $("body").on("click", function (e) {
                if ($(e.target).hasClass("divSub") || $(e.target).hasClass("inpt_searchV2")) {
                    e.stopPropagation();
                } else {
                    window.setTimeout(function () {
                        sub.hide();
                    }, 10);
                }
            });
        });
        txt.on("focus", function () {
            if (txt.val() != '') {
                sub.show();
            }
        }, 100);
        if (this.scrollPage) {
            sub.on("scroll", function () {
                if (this.scrollTop > this.scrollHeight - this.offsetHeight) {
                    if (sub.attr("lockmore") == "0") {
                        sub.attr("lockmore", "1");
                        objMain.ipage = objMain.ipage + 1;
                        var xul = objMain.xobj.find("ul");
                        var post1 = objMain.url + "?ipage=" + objMain.ipage + "&recnum=" + objMain.recnum + "&search=" + encodeURIComponent(txt.val());
                        $.get(post1, function (data) {
                            if (data.ErrorID == 0) {
                                for (i = 0 ; i < data.DT.length; i++) {
                                    var rec = data.DT[i];
                                    if (fnHTML) {
                                        fnHTML(xul, rec)
                                    }
                                }
                            } else {
                                xul.append("<div class='errorC'>" + data.ErrorMessage + "</div>")
                            }
                            sub.attr("lockmore", "0");
                        }).error(function () {
                            sub.attr("lockmore", "0");
                        });
                    }
                }
            });
        }
    }
}
//---------------------
var ptgProductSearchV2 = {
    id: '',
    xobj: null,
    url: "",
    scrollPage: true,
    ipage: 0,
    recnum: 100,
    maxpage: 0,
    pre: "",
    initControl: function (xid, fnHTML) {
        var objMain = this;
        this.id = xid;
        this.xobj = $("#" + xid);
        this.xobj.addClass("divSearchC");
        this.xobj.append("<input type='text' class='inpt_searchV2' id='inpt_searchV2' placeholder='" + objMain.pre + "'/>")
        this.xobj.append("<div class='divSub'lockmore='0',><ul></ul><div style='clear:both;float:none;'></div></div>")
        var sub = this.xobj.find(".divSub");
        var txt = this.xobj.find("input");
        var itop = txt.get(0).offsetHeight + txt.offset().top;
        //sub.css({ height: "calc(100vh - " + (itop + 60) + "px)" });
        sub.css({ height: "80vh" });
        sub.hide();
        txt.on("keyup", function () {
            sub.show();
            var xul = objMain.xobj.find("ul");
            xul.html('<div class="Boxloading1 midle_txt"><div class="loadingio-spinner-spin-c15mfkqpq9l"> <div class="ldio-5nvjiplt1za"> <div><div></div></div> <div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div></div></div></div>')
            objMain.ipage = 0;
            objMain.maxpage = 0;
            sub.attr("lockmore", "0");
            if (objMain.scrollPage) {
                objMain.ipage = 1;
            }
            var post1 = objMain.url + "?ipage=" + objMain.ipage + "&recnum=" + objMain.recnum + "&search=" + encodeURIComponent($(this).val());
            $.get(post1, function (data) {
                xul.html("");
                if (data.ErrorID == 0) {
                    for (i = 0 ; i < data.DT.length; i++) {
                        var rec = data.DT[i];
                        if (fnHTML) {
                            fnHTML(xul, rec)
                        }
                    }
                    objMain.maxpage = data.PageMax;
                } else {
                    xul.html("<div class='errorC'>" + data.ErrorMessage + "</div>")
                }
            });
        });
        txt.on("blur", function () {
            $("body").on("click", function (e) {
                if ($(e.target).hasClass("divSub") || $(e.target).hasClass("inpt_searchV2")) {
                    e.stopPropagation();
                } else {
                    window.setTimeout(function () {
                        sub.hide();
                    }, 10);
                }
            });

        });
        txt.on("focus", function () {
            if (txt.val() != '') {
                sub.show();
            }
        }, 100);
        if (this.scrollPage) {
            sub.on("scroll", function () {
                if (this.scrollTop > this.scrollHeight - this.offsetHeight) {
                    if (sub.attr("lockmore") == "0") {
                        sub.attr("lockmore", "1");
                        objMain.ipage = objMain.ipage + 1;
                        var xul = objMain.xobj.find("ul");
                        var post1 = objMain.url + "?ipage=" + objMain.ipage + "&recnum=" + objMain.recnum + "&search=" + encodeURIComponent(txt.val());
                        $.get(post1, function (data) {
                            if (data.ErrorID == 0) {
                                for (i = 0 ; i < data.DT.length; i++) {
                                    var rec = data.DT[i];
                                    if (fnHTML) {
                                        fnHTML(xul, rec)
                                    }
                                }
                            } else {
                                xul.append("<div class='errorC'>" + data.ErrorMessage + "</div>")
                            }
                            sub.attr("lockmore", "0");
                        }).error(function () {
                            sub.attr("lockmore", "0");
                        });
                    }
                }
            });
        }
    }
}


//---------------------
var ptgProductSearchV3 = {
    id: '',
    xobj: null,
    url: "",
    scrollPage: true,
    ipage: 0,
    recnum: 100,
    maxpage: 0,
    pre: "",
    icustid: "",
    initControl: function (xid, fnHTML) {
        var objMain = this;
        this.id = xid;
        this.xobj = $("#" + xid);
        this.xobj.addClass("divSearchC");
        this.xobj.append("<input type='text' id='inpt_searchV3' placeholder='" + objMain.pre + "'/>")
        this.xobj.append("<div class='divSub'lockmore='0',><ul></ul><div style='clear:both;float:none;'></div></div>")
        var sub = this.xobj.find(".divSub");
        var txt = this.xobj.find("input");
        var itop = txt.get(0).offsetHeight + txt.offset().top;
        //sub.css({ height: "calc(100vh - " + (itop + 60) + "px)" });
        sub.css({ height: "80vh" });
        sub.hide();
        txt.on("keyup", function () {
            sub.show();
            var xul = objMain.xobj.find("ul");
            xul.html('<div class="Boxloading1 midle_txt"><div class="loadingio-spinner-spin-c15mfkqpq9l"> <div class="ldio-5nvjiplt1za"> <div><div></div></div> <div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div></div></div></div>')
            objMain.ipage = 0;
            objMain.maxpage = 0;
            sub.attr("lockmore", "0");
            if (objMain.scrollPage) {
                objMain.ipage = 1;
            }
            var post1 = objMain.url + "?ipage=" + objMain.ipage + "&recnum=" + objMain.recnum + "&search=" + encodeURIComponent($(this).val()) + "&icustid=" + encodeURIComponent(objMain.icustid);
            //console.log(post1);

            $.get(post1, function (data) {
                xul.html("");
                if (data.ErrorID == 0) {
                    for (i = 0 ; i < data.DT.length; i++) {
                        var rec = data.DT[i];
                        if (fnHTML) {
                            fnHTML(xul, rec)
                        }
                    }
                    objMain.maxpage = data.PageMax;
                } else {
                    xul.html("<div class='errorC'>" + data.ErrorMessage + "</div>")
                }
            });
        });
        txt.on("blur", function () {
            $("body").on("click", function (e) {
                if ($(e.target).hasClass("divSub") || $(e.target).hasClass("inpt_searchV2")) {
                    e.stopPropagation();
                } else {
                    window.setTimeout(function () {
                        sub.hide();
                    }, 10);
                }
            });
        });
        txt.on("focus", function () {
            if (txt.val() != '') {
                sub.show();
            }
        }, 100);
        if (this.scrollPage) {
            sub.on("scroll", function () {
                if (this.scrollTop > this.scrollHeight - this.offsetHeight) {
                    if (sub.attr("lockmore") == "0") {
                        sub.attr("lockmore", "1");
                        objMain.ipage = objMain.ipage + 1;
                        var xul = objMain.xobj.find("ul");
                        var post1 = objMain.url + "?ipage=" + objMain.ipage + "&recnum=" + objMain.recnum + "&search=" + encodeURIComponent(txt.val()) + "&icustid=" + encodeURIComponent(objMain.icustid);
                        $.get(post1, function (data) {
                            if (data.ErrorID == 0) {
                                for (i = 0 ; i < data.DT.length; i++) {
                                    var rec = data.DT[i];
                                    if (fnHTML) {
                                        fnHTML(xul, rec)
                                    }
                                }
                            } else {
                                xul.append("<div class='errorC'>" + data.ErrorMessage + "</div>")
                            }
                            sub.attr("lockmore", "0");
                        }).error(function () {
                            sub.attr("lockmore", "0");
                        });
                    }
                }
            });
        }
    }
}
//---------------------

//---------------------
var ptgProductSearchV4 = {
    id: '',
    xobj: null,
    url: "",
    scrollPage: true,
    ipage: 0,
    recnum: 100,
    maxpage: 0,
    pre: "",
    icustid: "",
    initControl: function (xid, fnHTML) {
        var objMain = this;
        this.id = xid;
        this.xobj = $("#" + xid);
        this.xobj.addClass("divSearchC");
        this.xobj.append("<input type='text' id='inpt_searchV4' placeholder='" + objMain.pre + "'/>")
        this.xobj.append("<div class='divSub'lockmore='0',><ul></ul><div style='clear:both;float:none;'></div></div>")
        var sub = this.xobj.find(".divSub");
        var txt = this.xobj.find("input");
        var itop = txt.get(0).offsetHeight + txt.offset().top;
        //sub.css({ height: "calc(100vh - " + (itop + 60) + "px)" });
        sub.css({ height: "80vh" });
        sub.hide();
        txt.on("keyup", function () {
            sub.show();
            var xul = objMain.xobj.find("ul");
            xul.html('<div class="Boxloading1 midle_txt"><div class="loadingio-spinner-spin-f26t2ady0q"><div class="ldio-fdm74kyoijj"><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div></div></div></div>')
            objMain.ipage = 0;
            objMain.maxpage = 0;
            sub.attr("lockmore", "0");
            if (objMain.scrollPage) {
                objMain.ipage = 1;
            }
            var post1 = objMain.url + "?ipage=" + objMain.ipage + "&recnum=" + objMain.recnum + "&search=" + encodeURIComponent($(this).val()) + "&icustid=" + encodeURIComponent(objMain.icustid);
            //console.log(post1);

            $.get(post1, function (data) {
                xul.html("");
                if (data.ErrorID == 0) {
                    for (i = 0 ; i < data.DT.length; i++) {
                        var rec = data.DT[i];
                        if (fnHTML) {
                            fnHTML(xul, rec)
                        }
                    }
                    objMain.maxpage = data.PageMax;
                } else {
                    xul.html("<div class='errorC'>" + data.ErrorMessage + "</div>")
                }
            });
        });
        txt.on("blur", function () {
            $("body").on("click", function (e) {
                if ($(e.target).hasClass("divSub") || $(e.target).hasClass("inpt_searchV2")) {
                    e.stopPropagation();
                } else {
                    window.setTimeout(function () {
                        sub.hide();
                    }, 10);
                }
            });
        });
        txt.on("focus", function () {
            if (txt.val() != '') {
                sub.show();
            }
        }, 100);
        if (this.scrollPage) {
            sub.on("scroll", function () {
                if (this.scrollTop > this.scrollHeight - this.offsetHeight) {
                    if (sub.attr("lockmore") == "0") {
                        sub.attr("lockmore", "1");
                        objMain.ipage = objMain.ipage + 1;
                        var xul = objMain.xobj.find("ul");
                        var post1 = objMain.url + "?ipage=" + objMain.ipage + "&recnum=" + objMain.recnum + "&search=" + encodeURIComponent(txt.val()) + "&icustid=" + encodeURIComponent(objMain.icustid);
                        $.get(post1, function (data) {
                            if (data.ErrorID == 0) {
                                for (i = 0 ; i < data.DT.length; i++) {
                                    var rec = data.DT[i];
                                    if (fnHTML) {
                                        fnHTML(xul, rec)
                                    }
                                }
                            } else {
                                xul.append("<div class='errorC'>" + data.ErrorMessage + "</div>")
                            }
                            sub.attr("lockmore", "0");
                        }).error(function () {
                            sub.attr("lockmore", "0");
                        });
                    }
                }
            });
        }
    }
}
//---------------------
//---------------------

/*---------- End Add Date ---------- */
//----------- prototype เกี่ยวกับ convert วันที่ ----------

Date.prototype.addDays = function (days) {
    this.setDate(this.getDate() + days);
    return this;
};

Date.prototype.addMonths = function (months) {
    var idate2 = this;
    var iday = idate2.getFullYear();

    idate2 = new Date(idate2.getFullYear(), idate2.getMonth(), 1);
    idate2.setMonth(idate2.getMonth() + months);
    var iday2 = idate2.dayInMonths();
    if (iday > iday2) {
        iday = iday2;
    }

    idate2 = new Date(idate2.getFullYear(), idate2.getMonth(), iday);
    return idate2;
};

Date.prototype.toYMD = function () {
    if (this) {
        var y1 = this.getFullYear() + "";
        var m1 = (this.getMonth() + 1) + "";
        var d1 = this.getDate() + "";
        if (m1.length == 1) { m1 = "0" + m1; }
        if (d1.length == 1) { d1 = "0" + d1; }
        return y1 + "-" + m1 + "-" + d1;
    } else {
        return "";
    }
}
Date.prototype.toYMD2 = function () {
    if (this) {
        var y1 = this.getFullYear() + "";
        var m1 = (this.getMonth() + 1) + "";
        var d1 = this.getDate() + "";
        if (m1.length == 1) { m1 = "0" + m1; }
        if (d1.length == 1) { d1 = "0" + d1; }
        return y1 + "/" + m1 + "/" + d1;
    } else {
        return "";
    }
}

Date.prototype.toDMB = function () {
    if (this) {
        var y1 = (this.getFullYear() + 543) + "";
        var m1 = (this.getMonth() + 1) + "";
        var d1 = this.getDate() + "";
        if (m1.length == 1) { m1 = "0" + m1; }
        if (d1.length == 1) { d1 = "0" + d1; }
        return d1 + "/" + m1 + "/" + y1;
    } else {
        return "";
    }
}

Date.prototype.toDMBFull = function () {
    if (this) {
        var y1 = (this.getFullYear() + 543) + "";
        var m1 = this.getMonth();
        var d1 = this.getDate() + "";
        var A1 = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]
        return d1 + " " + A1[m1] + " " + y1;
    } else {
        return "";
    }
}

Date.prototype.toDateMonthTH = function () {
    if (this) {
        var m1 = this.getMonth();
        var d1 = this.getDate() + "";
        var A1 = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]
        return d1 + " " + A1[m1];
    } else {
        return "";
    }
}

Date.prototype.toDMY = function () {
    if (this) {
        var y1 = this.getFullYear() + "";
        var m1 = (this.getMonth() + 1) + "";
        var d1 = this.getDate() + "";
        if (m1.length == 1) { m1 = "0" + m1; }
        if (d1.length == 1) { d1 = "0" + d1; }
        return d1 + "/" + m1 + "/" + y1;
    } else {
        return "";
    }
}

Date.prototype.toDMBFullTime = function () {
    if (this) {
        var x2 = this.toDMBFull();
        var h1 = this.getHours() + "";
        var m1 = this.getMinutes() + "";
        var s1 = this.getSeconds() + "";
        if (h1.length == 1) { h1 = "0" + h1; }
        if (m1.length == 1) { m1 = "0" + m1; }
        if (s1.length == 1) { s1 = "0" + s1; }
        return x2 + " " + h1 + ":" + m1 + ":" + s1;
    } else {
        return "";
    }
}

Date.prototype.monthThai = function () {
    var idate2 = this;
    var A1 = "มกราคม;กุมภาพันธ์;มีนาคม;เมษายน;พฤษภาคม;มิถุนายน;กรกฎาคม;สิงหาคม;กันยายน;ตุลาคม;พฤศจิกายน;ธันวาคม".split(";");
    return A1[idate2.getMonth()];
}

Date.prototype.yearThai = function () {
    return this.getFullYear() + 543;
}

Date.prototype.monthyearThai = function () {
    return this.monthThai() + ' ' + (this.getFullYear() + 543);
}

Date.prototype.firstDate = function () {
    var firstDay = new Date(this.getFullYear(), this.getMonth(), 1);
    return firstDay;

}

Date.prototype.lastDate = function () {
    var lastDay = new Date(this.getFullYear(), this.getMonth(), this.dayInMonths());
    return lastDay;
}

Date.prototype.today = function () {
    var date1 = new Date();
    return new Date(date1.getFullYear(), date1.getMonth(), date1.getDate());
}

Date.prototype.dateonly = function () {
    return new Date(this.getFullYear(), this.getMonth(), this.getDate());
}

//------- หาจำนวนวันของแต่ละเดือน
Date.prototype.dayInMonths = function () {
    var idate1 = this;
    var iyear = idate1.getFullYear();
    var imonth = idate1.getMonth();
    var dayA = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    var iday = dayA[imonth];
    if (imonth == 1) {
        if (iyear % 4 == 0) {
            iday = 29;
        }
    }
    return iday;
}
function checkChar(x) {
    var b1 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_";
    var x2 = x.toUpperCase();
    var x4 = true;
    for (var i = 0; i < x2.length - 1 ; i++) {
        var x3 = x2.substring(i, i + 1);
        if (b1.indexOf(x3) < 0) {
            x4 = false;
            break;
        }
    }
    return x4;
}

function emailCheck(x) {
    var R1 = RegExp("^\\w+([-.]\\w+)*@\\w+([-]\\w+)*(\\.\\w+)*$");
    var k1 = true;
    if (x.search(R1) == -1) {
        k1 = false;
    }
    return k1;
}

function mobileCheck(x) {
    var R1 = RegExp("^0[689]\\d{8}$");
    var k1 = true;
    if (x.search(R1) == -1) {
        k1 = false;
    }
    return k1;
}

function zipcodeCheck(x) {
    var R1 = RegExp("^\\d{5}$");
    var k1 = true;
    if (x.search(R1) == -1) {
        k1 = false;
    }
    return k1;
}

function IDCardCheck(x) {
    var R1 = RegExp("^\\d{13}$");
    var k1 = true;
    if (x.search(R1) == -1) {
        k1 = false;
    }
    return k1;
}

function NameCheck(x) {
    var R1 = RegExp("^[A-Za-zก-ๅ]+(\\s+[.A-Za-zก-ๅ]+){1,2}$");
    var k1 = true;
    if (x.search(R1) == -1) {
        k1 = false;
    }
    return k1;
}

function CheckInt(x) {
    var R1 = RegExp("^\\d+$");
    var k1 = true;
    if (x.search(R1) == -1) {
        k1 = false;
    }
    return k1;
}

function emailOrTelCheck(x) {
    var R1 = RegExp("^\\d{10}$|^\\w+([-.]\\w+)*@\\w+([-]\\w+)*(\\.\\w+){1,}$");

    var k1 = true;
    if (x.search(R1) == -1) {
        k1 = false;
    }
    return k1;
}
function addlogUser(F, T, V) {
    var post1 = 'f=' + encodeURIComponent(F);
    post1 += '&t=' + encodeURIComponent(T);
    post1 += '&v=' + encodeURIComponent(V);
    $.get("/LogisticsReport/addlog", post1, function (data) {
        console.log(data);
    });
}