var jsonStr = '{"Page":[{"PageId":"","PageName":"","PageMap":"","xstring":"","PageTitle":"","PagePrint":""},{"PageId":"","PageName":"","PageMap":"","xstring":"","PageTitle":"","PagePrint":""}]}'; // ' + xPage + '
var objData = JSON.parse(jsonStr);
var objTemp = $("<div id='objTemp'></div>");
var mPop;
var xobjDtl;
var DT_Comment;
function ocSLMonth(xobj) {
    $("html").css("overflow", "hidden");
    var xstr = "<div class='scrollB divSlMonth'>";
    for (var i = 0 ; i < mName.length ; i++) {
        xstr += "<div xid='" + (i + 1) + "' class='listM' onclick='ocSLMonthClick(this)'>" + mName[i] + "</div>"
    }
    xstr += "</div>";
    mPop = $.dialog({
        boxWidth: '250px',
        title: "เลือกเดือน",
        useBootstrap: false,
        backgroundDismiss: function () {
            $("html").css("overflow", "auto");
        },
        bgOpacity: .5,
        draggable: false,
        closeIcon: function () {
            $("html").css("overflow", "auto");
        },
        content: xstr
    });

}

function ocSLMonthClick(xobj) {
    if (SelectMonth != $(xobj).attr("xid")) {
        SelectMonth = $(xobj).attr("xid");
        $(".spMonthYear").html($(xobj).html() + " " + (SelectYear + 543));
        rptMonth1.currentdate = new Date(SelectYear, SelectMonth - 1, 1)
        ocReport();
    }
    mPop.close();
    $("html").css("overflow", "auto");
}

function ocPrintD(xobj) {
    xobj = $(xobj);
    var xlink = setLink(xobj);
    window.open(xlink);
    //if (xobj.attr("xtype") == "Excel") {
    //    var htm = '    <div class="position-fixed d-flex  justify-content-center align-items-center " id="loading1" style="top:0; z-index:9999999999; bottom:0; left:0; right:0; background-color:rgbA(100,100,100,0.1);"> '
    //            + '<div class="loadingio-spinner-spin-c15mfkqpq9l">'
    //                + '<div class="ldio-5nvjiplt1za"> '
    //                    + '<div><div></div></div> <div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div> '
    //                + '</div> '
    //            + '</div> '
    //            + '</div>';
    //    $("#xloading").html(htm);
    //    $(".zone-Rptloading").show();
    //    $.get(xlink, function (data) {
    //        console.log(data);
    //        if (data.ErrorID == 0) {

    //        } else  {
    //            alertCX(data.ErrorMessage);
    //        } 


    //        $("#xloading").html("");
    //        $(".zone-Rptloading").hide();
    //    });
    //} else {
    //    window.open(xlink);
    //}

}

function tbPageResize() {
    var docwidth = $(document).width();
    docwidth = (docwidth * 0.95) - 30; // 95%  ; 30 padding
    $(".tbDataPge").closest(".jconfirm-content").width(docwidth);
}

function ocPageDtl(xobj, pageN) {

    $(".xnodata").remove();
    var xstring = objData.Page[pageN - 1].xstring;
    $("#divPopTitle").html(objData.Page[pageN - 1].PageTitle);
    $(".jconfirm-content > div").html(xstring);
    currentPageN = pageN;
    $("#divPageMap").html(objData.Page[pageN - 1].PageMap);
    $(".zone-print").html(objData.Page[pageN - 1].PagePrint)
    tbPageResize();
    $('#tbDataPageSort').dataTable({
        "bPaginate": false,
        "bLengthChange": false,
        "bFilter": true,
        "bInfo": false,
        "bAutoWidth": false,
        searching: false
    });
    _PopID = objData.Page[pageN - 1].PageId;
}

var _Title = "";
function ocLinkR(xobj) {
    xobj = $(xobj);
    var xReportName = xobj.attr("xreportname");
    var clickDate = new Date(SelectYear, SelectMonth - 1, SelectDay);
    var iSED = SelectYear + '-' + SelectMonth + '-' + SelectDay;
    var xlink = setLink(xobj);
    _Title = "";
    if (xobj.attr("xlinktype") == "PopUp") {

        _PopID = valA(xobj.attr("xreportID"));
        var xprint = "<div class='zone-print'>";
        if (xobj.attr("xlinkexport") != "") {
            xprint += "<div class='bg-style bt-brint bt-excel' xreportlink='" + xobj.attr("xlinkexport") + "' xtype='Excel' xreportID='" + xobj.attr("xreportID") + "' onclick='ocPrintD(this)'></div>";
        }

        if (xobj.attr("xlinkpdf") != "") {
            xprint += "<div class='bg-style bt-brint bt-pdf' xreportlink='" + xobj.attr("xlinkexport") + "' xtype='Crystal' xreportID='" + xobj.attr("xreportID") + "' onclick='ocPrintD(this)'></div>";
        }
        xprint += "</div>";

        var xtitle = "<div class='txtPopTitle' id='divPopTitle'><span id='spReportName'>" + xReportName + "</span><span id='spTitle' style='margin-left:10px;'></span></div><span class='txtPopTitle txtPopTitle-Day' onclick='goTabDay()'>วันที่ " + clickDate.toDMBFull() + "</span>"; //
        xtitle += "<div id='divSearch' style='width:100%;margin:auto 0;text-align:center;'>"
                       + "<input type='text' class='search' id='ipSearchM' style='min-width:40%;width:200px; border:solid 1px #999;' onkeyup='searchDtl(this);' placeholder='ค้นหา' />"
                       + "</div>"
                       + xprint
                       + "<div id='divPageMap' class='divPageMap' style='float:left'></div>";
        $("html").css("overflow", "hidden");
        $.dialog({
            boxWidth: '95%',
            title: xtitle,
            useBootstrap: false,
            backgroundDismiss: function () {
                $("html").css("overflow", "auto");
            },
            bgOpacity: .5,
            draggable: false,
            closeIcon: function(){
                $("html").css("overflow", "auto");
            },
            content: function () {
                var self = this;
                return $.ajax({
                    url: xlink,
                    dataType: 'json',
                    method: 'get'
                }).done(function (data) {
                    if (data.ErrorID != 0) {
                        self.setContent(data.ErrorMessage);
                        return false;
                    } else if (data.DS.Table == 0) {
                        self.setContent("ไม่พบข้อมูล");
                        return false;
                    }

                    var x = tbDataPage(xobj.attr("xreportID"), "", data, 1);
                    self.setContent(x);
                    window.setTimeout(function () {
                        var xtitle = "";
                        if (_Title != "" && _Title != undefined) {
                            xtitle += "( " + _Title + " )";
                        }
                        $("#spTitle").html(xtitle);
                        tbPageResize();
                        $('#tbDataPageSort').dataTable({
                            "bPaginate": false,
                            "bLengthChange": false,
                            "bFilter": true,
                            "bInfo": false,
                            "bAutoWidth": false,
                            searching: false
                        });
                    }, 500);

                }).fail(function () {
                    self.setContent('Something went wrong.');
                });
            }
        });



    } else { // Link
        window.open(xlink);
    }
}

function tbDataPage(xid, xname, data, toPageN) {
    var DT = data.DS.Table; // ข้อมูลรายงาน
    var DT2 = data.DS.Table1; // DT เช็คว่ามีข้อมูลในวัน

    if (toPageN > objData.Page.length) {
        objData['Page'].push({ "PageId": "", "PageName": "", "PageMap": "", "xstring": "", "PageTitle": "", "PagePrint": "" });
        jsonStr = JSON.stringify(objData);
    }

    var xPageMap = "<div class='divPageMap Link_CF'>";
    if (toPageN == 1) {
        xPageMap += "<span onclick='ocPageDtl(this,1)'></span>"
    } else {
        xPageMap += "<span onclick='ocPageDtl(this,1)'>หน้าหลัก</span>"
        for (var i = 1 ; i < toPageN  ; i++) {
            if (i == toPageN - 1) {
                xPageMap += "<span class='half'><img style='width:8px; margin:0 5px;' src='/Images/PTGWeb/W-1.png' /></span>"
                          + "<span onclick='ocPageDtl(this," + (i + 1) + ")'>" + xname + "</span>";
            }
            else {
                xPageMap += "<span class='half'><img style='width:8px; margin:0 5px;' src='/Images/PTGWeb/W-1.png' /></span>"
                          + "<span onclick='ocPageDtl(this," + (i + 1) + ")'>" + objData.Page[i].PageName + "</span>";
            }
        }
    }
    xPageMap += "</div>";

    if (DT.length == 0) {
        x = "<div class='w-100 d-flex justify-content-center xnodata' style='font-size:5rem;'><div class='w-25' ><img class='w-100' src='/Images/ReportProduction/no-data-found.png' /></div></div>";
        //return false;
    } else {
        _Title = DT[0].txtTitle;
        var numCol = Object.keys(DT[0]).length;
        var arrColName = (DT[0]["xcolname"]).split("||");
        var StartColIndex = DT[0]["StartColIndex"];
        var x = "<div id='xloadingPage' class='zone-Rptloading RptloadingData' style='display:none;'></div>";

        x += "<table class='table tbData tbSearch tbDataPge' id='tbDataPageSort' >"; // ซ่อนค่า subreporttype    
        x += "<thead>"
        x += "<tr class='header'>";//
        for (var i = StartColIndex ; i < numCol ; i++) {
            x += "<th class='col" + (i - StartColIndex) + "x col" + (i + 1) + " tdx '>" + arrColName[i - StartColIndex] + "</th>"; //Object.keys(data.DT[0])[i]
        }
        x += "</tr>";
        x += "</thead>"
        var pname = "";

        var arrTotal = [];
        var arrCheckC = new Array(DT.length + numCol);
        //var h = 0;

        for (var a = 0; a < arrCheckC.length; a++) {
            arrCheckC[a] = new Array(2);
        }

        var stopEmpty = 0;
        for (var i = 0; i < DT.length ; i++) {
            var rec = DT[i];
            var arrColType = (rec["xcoltype"]).split("|");
            var RecType = rec.RecType;

            if (RecType == "") {
                x += "<tr ";
                for (var k = 0 ; k < numCol ; k++) {
                    x += " xc-" + Object.keys(DT[0])[k] + "='" + rec[Object.keys(DT[i])[k]] + "'";
                }
                x += " >";
                for (var z = StartColIndex ; z < numCol ; z++) {
                    var xVal = "";
                    var xClass = "";
                    var xFn = "";
                    var xAttr = "";
                    var xalign = "left";
                    var iColType = arrColType[z - StartColIndex];
                    var iColType2 = iColType.split("#");
                    var xColType = iColType2[0];
                    var ValType = xColType.split(":")[0];
                    var ValAlign = xColType.split(":")[1];

                    var ValStyle = iColType2[1];

                    xVal = rec[Object.keys(DT[0])[z]];

                    if (ValType == "F" || ValType == "I" || ValType == "S") {
                        xalign = "right";
                        xVal = toFixedIfNecessary(rec[Object.keys(DT[0])[z]], 2);
                    }


                    if (ValStyle == "L" || ValStyle == "LP") {
                        xFn = "onclick='ocDocLink(this)'";
                        xClass += " colLinkDoc";
                    }

                    if (ValStyle == "P" || ValStyle == "LP") {
                        xClass += " colDtl1";
                    }



                    if (ValAlign != "") {
                        if (ValAlign == "C") {
                            xalign = "center";
                        } else if (ValAlign == "R") {
                            xalign = "right";
                        } else if (ValAlign == "L") {
                            xalign = "left";
                        }
                    }

                    if (DT2 != undefined) {
                        // กรองเฉพาะ RecID ที่จะเทียบ ลดการวน loop
                        var DT_filter = DT2.filter(function (v) {
                            return v.RecID == rec.RecID;
                        });

                        for (var f = 0; f < DT_filter.length; f++) {
                            var recK = DT_filter[f];
                            for (var j = 0; j < Object.keys(DT_filter[0]).length; j++) {
                                if (Object.keys(recK)[j] == "ClassRow") { // ใส่ Class ทั้งแถว
                                    xClass += " " + recK[Object.keys(recK)[j]];
                                }

                                if (rec.RecID == recK.RecID && Object.keys(rec)[z] == Object.keys(recK)[j] && recK[Object.keys(recK)[j]] == 2) {
                                    xClass += " tdTxtFail";
                                    break;
                                } else if (rec.RecID == recK.RecID && Object.keys(rec)[z] == Object.keys(recK)[j] && recK[Object.keys(recK)[j]] == 1) {
                                    xClass += " tdTxtPass";
                                }
                                
                            }

                        }
                    }


                    arrCheckC[i][z] = xVal + "";
                    var xVal2 = xVal + "";

                    //// ### ค่าว่างทำให้ sort เพี้ยน
                    ////if (i > 0 && stopEmpty == 0 && z > StartColIndex) {
                    ////    if (arrCheckC[i][z] == arrCheckC[i - 1][z] && ValType != "F" && ValType != "S" && ValType != "I" ) {
                    ////        xVal2 = "";
                    ////        xClass += " colEmpty";
                    ////    } else {
                    ////        stopEmpty = 1;
                    ////    }
                    ////}
                    x += "<td align='" + xalign + "' class='col" + (z - StartColIndex) + "x col" + (z + 1) + " Txtsearch " + xClass + "' xc='" + Object.keys(DT[0])[z] + "' " + xAttr + " " + xFn + " xcoltype='" + ValType + "' xval='" + xVal + "' >" + xVal2 + "</td>";
                }
                x += "</tr>";
                stopEmpty = 0;
            } // RecType == ""
            else {
                x += "<tfoot><tr class='Total " + RecType + "'  align='center'>";

                var arrColSpan = (rec.xcolspan).split("||");
                var iM = 0;
                for (var z = StartColIndex ; z < numCol ; z++) {
                    if (iM < arrColSpan.length) {
                        var arrColSpan2 = arrColSpan[iM].split("#");
                        var xI = arrColSpan2[0];
                        var xN = arrColSpan2[1];
                        var xS = arrColSpan2[2];

                        if (valA(xI) == z) {
                            x += "<td colspan='" + xS + "' >";
                            x += xN;
                            x += "</td>";
                            iM += 1;
                            z += valA(xS);
                            if (z >= numCol) {
                                break;
                            }
                        }
                    }


                    var xClass = "";
                    if (DT2 != undefined) {
                        // กรองเฉพาะ RecID ที่จะเทียบ ลดการวน loop
                        var DT_filter = DT2.filter(function (v) {
                            return v.RecID == rec.RecID;
                        });
                        for (var f = 0; f < DT_filter.length; f++) {
                            var recK = DT_filter[f];
                            for (var j = 0; j < Object.keys(DT_filter[0]).length; j++) {
                                if (rec.RecID == recK.RecID && Object.keys(rec)[z] == Object.keys(recK)[j] && recK[Object.keys(recK)[j]] == 2) {
                                    xClass += " tdTxtFail";
                                    break;
                                } else if (rec.RecID == recK.RecID && Object.keys(rec)[z] == Object.keys(recK)[j] && recK[Object.keys(recK)[j]] == 1) {
                                    xClass += " tdTxtPass";
                                }
                            }

                        }
                    }

                    x += "<td align='right' class='" + xClass + "'>" + toFixedIfNecessary(rec[Object.keys(rec)[z]], 2) + "</td>";


                }

                x += "</tr></tfoot>";
            } // RecType == "GrandTotal"


        } // End For DT


        x += "</table>";
        //x += "</div>"
    }



    objData.Page[toPageN - 1].PageId = xid;
    objData.Page[toPageN - 1].PageName = xname;
    objData.Page[toPageN - 1].PageMap = xPageMap;
    objData.Page[toPageN - 1].xstring = x;
    objData.Page[toPageN - 1].PageTitle = $("#divPopTitle").html();
    objData.Page[toPageN - 1].PagePrint = $(".zone-print").html();
    currentPageN = toPageN;
    $("#divPageMap").html(xPageMap);
    return x;
}

function searchDtl(xobj) {
    Col8 = 0.00;
    var x1 = xobj.value.toLowerCase();
    if (x1 == "") {
        $(xobj).closest(".jconfirm-box").find(".jconfirm-content > div").html(objData.Page[currentPageN - 1].xstring);
        return false;
    }
    var xzone = $(xobj).closest(".zoneData");
    var trA = $(".tbSearch tr");
    var xtr8 = $(".tbSearch tr td.col8");
    var xth8 = $(".tbSearch tr td.tdTotalQty");
    var arrTotal = [];
    for (var i = 0; i < trA.length; i++) {

        var ifound = false;
        var xtr = $(trA[i]);
        if (xtr.hasClass("arrowH")) {
            ifound = true;
        } else {
            var spA = xtr.find(".Txtsearch");
            for (var j = 0; j < spA.length; j++) {
                var sp = $(spA[j]);
                var x2 = sp.attr("xval");
                x2 = x2.toLowerCase();
                if (x2.indexOf(x1) >= 0) {
                    ifound = true;
                    break;
                }
            }
        }

        if (xtr.hasClass("header")) {
            ifound = true;
        }

        if (xtr.hasClass("total")) {
            ifound = true;
        }


        if (ifound) {
            var trFound = $(trA[i]);
            if (!(trFound.hasClass("total")) && !(trFound.hasClass("header"))) {

                // บวกคอลัม S
                for (var z = 0 ; z < (trFound.find("td")).length ; z++) {
                    var tdS = $(trFound.find("td")[z]);
                    if (tdS.attr("xcoltype") == "S") {
                        var xSum = valA(arrTotal[z]) + valA(tdS.html());
                        arrTotal[z] = xSum;
                    }
                }
            }

            // ใส่คอลัม S
            if (arrTotal.length > 0) {
                for (var j = 1 ; j < arrTotal.length ; j++) {
                    if (valA(arrTotal[j]) > 0) {
                        $(".tbSearch .tdTotalQty.tds" + (j - 1)).html(toFixedIfNecessary(arrTotal[j], 2));
                    }
                }
            } else {
                $(".tbSearch .tdTotalQty").html(toFixedIfNecessary(arrTotal[j], 2));
            }
            if (x1 == "") {
                $.each($(xtr).closest("table").find(".Txtsearch"), function (i, j) {
                    $(this).html($(this).attr("xval2"));
                });
            } else {
                $.each($(xtr).find(".Txtsearch"), function (i, j) {
                    var xVal = $(this).html();
                    $(this).html($(this).attr("xval"));
                    $(this).attr("xval2", xVal);

                });
            }
            xtr.show();

        } else {
            xtr.hide();
        }

    }
}

function getHoliday(xdata) {
    var txtDay = '';
    var post2 = 'y=' + SelectYear + '&m=' + SelectMonth;
    $.post("/Logistics/PTGHoliday", post2, function (data) {

        if (data.ErrorID == 0) {
            var DTH = data.DT
            var o = 0;
            for (var h = 0; h < DTH.length; h++) {
                var rec = DTH[h];
                if (o == 0) {
                    txtDay += rec.HolidayDate;
                } else {
                    txtDay += '|' + rec.HolidayDate;
                }
                o += 1;
            }
            objTemp.removeData("txtDay" + SelectYear + "" + SelectMonth);
            objTemp.data("txtDay" + SelectYear + "" + SelectMonth, txtDay);

            tbR(xdata);
        }
    });
}


function alertCX(xmessage, isError, xtitle) {
    if (xtitle == undefined) {
        if (isError == false || isError == undefined) {
            xtitle = "PTG";
        } else {
            xtitle = "Error";
        }
    }
    var classError = "dark";
    if (isError) {
        classError = "red";
    }

    $.alert({
        title: xtitle,
        content: xmessage,
        //type: classError,
        boxWidth: '300px',
        useBootstrap: false

    });
}

function toFixedIfNecessary(value, dp) {
    value = valA(value)
    if (dp == undefined) {
        dp = 2;
    }
    var x1 = (+parseFloat(value).toFixed(dp)) + '';
    var a1 = x1.split(".");
    x1 = numberFormat(valA(a1[0]), 0);

    var x2 = x1;
    if (a1[1] != undefined) {
        x2 = x1 + '.' + a1[1];
    }
    return x2;
}

function getUrlVars() {
    var vars = {};
    var parts = window.location.href.replace(/[?&]+([^=&]+)=([^&]*)/gi, function (m, key, value) {
        vars[key] = value;
    });
    return vars;
}



function ocDocLink(xobj) {
    var xobj2 = $(xobj);

    xobj = $(xobj);
    if (xobj.html() == "") {
        return false;
    }
    
    var Key1 = xobj2.attr('xc');
    var Key2 = "";
    var Key3 = "";
    var Key4 = "";
    //alert(_PopID + " # " + Key1);
    $.get("/ReportMP22/getReportLink?ReportID=" + _PopID + "&SubReport=1"
        + "&xkey1=" + encodeURIComponent(Key1) + "&xkey2=" + encodeURIComponent(Key2) + "&xkey3=" + encodeURIComponent(Key3) + "&xkey4=" + encodeURIComponent(Key4)
    , function (data) {

        if (data.ErrorID == 0) {
            if (data.DT.length > 1) {
                $("html").css("overflow", "hidden");
                $.dialog({
                    boxWidth: '700px',
                    title: "<div class='boxTitle-r'>เลือกรายงาน</div>",
                    useBootstrap: false,
                    backgroundDismiss: function () {
                        $("html").css("overflow", "auto");
                    },
                    bgOpacity: .5,
                    draggable: false,
                    closeIcon: function () {
                        $("html").css("overflow", "auto");
                    },
                    content: function () {
                        var xstr = "<div class='divLinkR' >";
                        for (var i = 0 ; i < data.DT.length ; i++) {
                            var rec = data.DT[i];
                            var xClose = "";
                            if (rec.isOpen != 1) {
                                xClose = "isClose";
                            }
                            ximg = $("<div class='bg-style LinkR-RImage'></div>");
                            ximg.css("background-image", "url(\"/" + rec.ReportImage + "\")");
                            xstr += "<div class='LinkR-List " + xClose + "' onclick='ocLinkR(this)' xreportID='" + rec.ReportID + "' xreportname='" + rec.ReportName + "' xlinktype='" + rec.LinkType + "' xreportlink='" + rec.ReportLink + "' xlinkexport='" + rec.LinkExport + "' xlinkpdf='" + rec.LinkPDF + "' >"
                                 + ximg.prop('outerHTML')
                                 + "<div class='LinkR-RName'>" + rec.ReportName + "</div>"
                                 + "</div>";
                        }
                        xstr += "</div>"
                        return xstr;
                    }
                });

            } else if (data.DT.length == 1) {
                var rec = data.DT[0];
                if (rec.isOpen == 0) {
                    return false;
                }
                var xobj2 = "<div class='LinkR-List' onclick='ocLinkR(this)' xreportID='" + rec.ReportID + "' xreportname='" + rec.ReportName + "' xlinktype='" + rec.LinkType + "' xreportlink='" + rec.ReportLink + "' xlinkexport='" + rec.LinkExport + "' xlinkpdf='" + rec.LinkPDF + "' ></div>";
                ocDocLinkX(xobj2, xobj);
            }
        } else {
            alertCX(data.ErrorMessage);
            return false;
        }
    });

    return false;

}

function ocDocLinkX(xobjR, xobjD) {
    xobjR = $(xobjR);
    xobjDtl = $(xobjD);
    var xlink = "";
    if (xobjR.attr("xlinktype") == "Link") {
        xlink = setLink(xobjR);
        window.open(xlink);
        return false;
    }


    var htm = '    <div class="position-fixed d-flex  justify-content-center align-items-center " id="loading1" style="top:0; z-index:9999999999; bottom:0; left:0; right:0; background-color:rgbA(100,100,100,0.1);"> '
    + '<div class="loadingio-spinner-spin-c15mfkqpq9l">'
        + '<div class="ldio-5nvjiplt1za"> '
            + '<div><div></div></div> <div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div><div><div></div></div> '
        + '</div> '
    + '</div> '
    + '</div>';
    $("#xloadingPage").html(htm);
    $("#xloadingPage").show();
    $(".divPageMap").html("");
    $(".tbSearch").hide();


    var PageN = currentPageN + 1;
    xlink = xobjR.attr("xreportlink");
    var xpost = "";
    var PageName = "";
    _PopID = valA(xobjR.attr("xreportID"));
    var iSED = SelectYear + '-' + SelectMonth + '-' + SelectDay;
    if (_PopID == 18) {
        xpost = "?JobDate=" + encodeURIComponent(iSED);
        var Factory = 0;
        if (xobjDtl.attr("xc") == "TruckFac1") {
            Factory = 1;
            PageName += "โรง 1";
        } else if (xobjDtl.attr("xc") == "TruckFac2") {
            Factory = 2;
            PageName += "โรง 2";
        } else if (xobjDtl.attr("xc") == "TruckFac3") {
            Factory = 3;
            PageName += "โรง 3";
        }

        //PageName += " กะที่ " + xobjDtl.closest("tr").attr("xc-workshift") + " (ช่วงเวลา " + xobjDtl.closest("tr").attr("xc-h") + ")";
        //xpost += "&WorkShift=" + xobjDtl.closest("tr").attr("xc-workshift") + "&Factory=" + encodeURIComponent(Factory) + "&HrIn=" + encodeURIComponent(xobjDtl.closest("tr").attr("xc-hr_in"));

        PageName += " (ช่วงเวลา " + xobjDtl.closest("tr").attr("xc-h") + ")";

        xpost += "&Factory=" + encodeURIComponent(Factory) + "&HrIn=" + encodeURIComponent(xobjDtl.closest("tr").attr("xc-hr_in"));

    }

    if (_PopID == 43) {
        PageName += xobjDtl.closest("tr").attr("xc-checkrunno");
        xpost += "?JobDate=" + encodeURIComponent(iSED);
        xpost += "&CheckRunno=" + encodeURIComponent(xobjDtl.closest("tr").attr("xc-checkrunno"));

    }


    var xprint = "";
    if (xobjR.attr("xlinkexport") != "" && xobjR.attr("xlinkexport") != undefined) {
        xprint += "<div class='bg-style bt-brint bt-excel' xreportlink='" + xobjR.attr("xlinkexport") + "' xtype='Excel' xreportID='" + xobjR.attr("xreportID") + "' xpost='" + xpost + "' onclick='ocPrintD(this)'></div>";
    }

    if (xobjR.attr("xlinkpdf") != "" && xobjR.attr("xlinkexport") != undefined) {
        xprint += "<div class='bg-style bt-brint bt-pdf' xreportlink='" + xobjR.attr("xlinkexport") + "' xtype='Crystal' xreportID='" + xobjR.attr("xreportID") + "' xpost='" + xpost + "' onclick='ocPrintD(this)'></div>";
    }
    $(".zone-print").html(xprint);

    $.get(xlink + xpost, function (data) {
        var x = tbDataPage(_PopID, PageName, data, PageN);
        xobjDtl.closest(".jconfirm-content > div").html(x);
        $("#spReportName").html(xobjR.attr("xreportname"));
        tbPageResize();
        $('#tbDataPageSort').dataTable({
            "bPaginate": false,
            "bLengthChange": false,
            "bFilter": true,
            "bInfo": false,
            "bAutoWidth": false,
            searching: false
        });

        $("#xloadingPage").hide();
    });


}


function cvDate22_1(x) {
    var A1 = x.split("/");
    var date1 = null;
    try {
        var xYear = parseFloat(A1[2]);
        if (xYear > 2500) { xYear = xYear - 543;}
        date1 = new Date(xYear, parseFloat(A1[1]) - 1, parseFloat(A1[0]));
    } catch (ex) {
        date1 = null;
    }
    return date1;
}


function cvDate22_2(x) {
    var A1 = x.split("/");
    var date1 = parseFloat(A1[2]) + '-' + parseFloat(A1[1]) +  '-' + parseFloat(A1[0]);
   
    return date1;
}

function ocMap(xobj, e) {
    var xobj2 = $(e.target);
    var eq = xobj2.closest("tr").attr('xequipid');
    var vi = xobj2.closest("td").find(".divVID");
    $("#divCarMap").html('ติดตามการขนส่งทะเบียน ' + vi.html());
    ocCarGPS(eq);
}

function ocCarGPS(carid) {
    var post1 = "EquipID=" + encodeURIComponent(carid);
    var ShowMap = 'map'; /*ชื่อ id ที่จะให้โชว์ Map*/
    if (carid != "") {
        $.get("/PTGWeb/GetCarGPS?" + post1, function (data) {

            if (data.indexOf("OK") == 0) {
                //alert(data);
                var A1 = data.split("|");

                //ละติจูด
                var Latitude = A1[1];
                if (Latitude == "" || Latitude == undefined || Latitude == null || Latitude == "null" || Latitude == "NULL") {
                    alert("Latitude มีค่าว่าง ไม่สามารถดูแผนที่ได้ กรุณาลองใหม่อีกครั้ง");
                    return false;
                }

                //ลองติจูด
                var Longitude = A1[2];
                if (Longitude == "" || Longitude == undefined || Longitude == null || Longitude == "null" || Longitude == "NULL") {
                    alert("Longitude มีค่าว่าง ไม่สามารถดูแผนที่ได้ กรุณาลองใหม่อีกครั้ง");
                    return false;
                }

                var IsMap = A1[3];
                if (IsMap == "0") {
                    alert("ขออภัย รถคันนี้ไม่ได้ติดตั้ง GPS");
                    return false;
                }
                else {
                    initMap1(Latitude, Longitude);
                    //console.log(Latitude + " / " + Longitude);
                    $('#allemp').modal('show');
                }
            }
            else {
                $("#map").html("");
            }
        });
    }
    else {
        alert("รหัสรถคันนี้มีค่าว่าง");
    }
}

function initMap1(ilat, ilng) {
    var GKey = 'AIzaSyAO4ofX3V2ah7Rr1irEtkFQkQU_e8-pRak';
    var jlat = parseFloat(ilat);
    var jlng = parseFloat(ilng);
    var ximg = "<img src='/images/GPS/carGps.png' style='height:20px;' align='absmiddle'/> ";
    var uluru = { lat: jlat, lng: jlng };
    var url = "https://maps.googleapis.com/maps/api/geocode/json?latlng=" + ilat + "," + ilng + "&key=" + GKey + "&language=th";
    $.getJSON(url, function (data) {
        var x5 = "";
        if (data.results.length > 0) {
            x5 = data.results[0].formatted_address;
        }
        var map = new google.maps.Map(document.getElementById("map"), {
            zoom: 15,
            center: uluru
        });
        var marker = new google.maps.Marker({
            position: uluru,
            map: map,
            title: x5
        });

        var infowindow = new google.maps.InfoWindow({
            content: x5 = ximg + x5
        });
        marker.addListener('click', function () {
            infowindow.open(map, marker);
        });
        infowindow.open(map, marker);
    });
}