/**
/**
 * Created by Victor on 12.06.2015.
 */
Ext.define('top.tools.Util', {
    statics: {


        toXML: function (text) {
            try {
                var xml = null;

                if (window.DOMParser) {

                    var parser = new DOMParser();
                    xml = parser.parseFromString(text, "text/xml");

                    var found = xml.getElementsByTagName("parsererror");

                    if (!found || !found.length || !found[0].childNodes.length) {
                        return xml;
                    }

                    return null;
                } else {

                    xml = new ActiveXObject("Microsoft.XMLDOM");

                    xml.async = false;
                    xml.loadXML(text);

                    return xml;
                }
            } catch (e) {
                // suppress
            }

        },
        toQueryParams: function (obj) {
            var str = [];
            for (var p in obj) {
                if (obj.hasOwnProperty(p)) {
                    str.push(encodeURIComponent(p) + "=" + encodeURIComponent(obj[p]));
                }
            }
            return str.join("&");
        },
        getYMDDate: function (s) { //get Date from Yahoo format 2014-06-19
            if (!s) {
                return '';
            }
            var ar = s.split(' ').shift().split('-'),
                d = new Date(ar[0], ar[1] - 1, ar[2]);
            return d.getTime();
        },
        toLen: function (s, len, append) {
            append = append || '0';
            len = len || 2;
            s = "" + s;
            while (s.length < len) {
                s = append + s;
            }
            return s;
        },
        timeNow: function () {
            var d = new Date();
            return top.tools.Util.toLen(d.getHours()) + ":" + top.tools.Util.toLen(d.getMinutes()) + ":" +
                top.tools.Util.toLen(d.getSeconds()) + ":" + top.tools.Util.toLen(d.getMilliseconds(), 3);
        },

        themePar: {},


        getTheme: function (cls, ccs) {

            function getStyle(className_) {

                var styleSheets = window.document.styleSheets;
                var styleSheetsLength = styleSheets.length;
                for (var i = 0; i < styleSheetsLength; i++) {
                    var classes = styleSheets[i].rules || styleSheets[i].cssRules;
                    var classesLength = classes.length;
                    for (var x = 0; x < classesLength; x++) {
                        if (classes[x].selectorText == className_) {
                            var ret;
                            if (classes[x].cssText) {
                                ret = classes[x].cssText;
                            } else {
                                ret = classes[x].style.cssText;
                            }
                            if (ret.indexOf(classes[x].selectorText) == -1) {
                                ret = classes[x].selectorText + "{" + ret + "}";
                            }
                            return ret;
                        }
                    }
                }

            }


            var p = top.tools.Util.themePar[cls];


            if (!p) {
                switch (cls) {
                    case 'textColor':
                        var sl = getStyle('.x-panel-body-default');
                        p = $(".x-panel-body-default").css("color");
                        break;
                    default :
                        p = $(cls).css(ccs);
                }
                top.tools.Util.themePar[cls] = p;
            }
            return p;
        },

        idg: 0,
        getId: function (key) {
            top.tools.Util.idg++;
            return (key || '') + top.tools.Util.idg;
        },

        getFixFieldEnum: function (tag, value) {
            return _.find(CONTROLLER.serverFiles.fix.fix.fields.field, function (f) {
                return f._number == tag
            })
        },
        getFixFieldValue: function (tag, value) {
            var ar = _.find(CONTROLLER.serverFiles.fix.fix.fields.field, function (f) {
                return f._number == tag
            });
            var val = _.find(ar, function (v) {
                return v._enum == value
            })
            return val ? val._description : value;
        },

        prepareGridColumns: function (columns) {
            var c, cols = [];
            for (var j = 0; j < columns.length; j++) {
                c = {hidden: columns[j].hidden, dataIndex: columns[j].dataIndex, width: columns[j].width};
                if (!!columns[j].locked) {
                    c.locked = columns[j].locked
                }
                cols[columns[j].fullColumnIndex] = c;
            }
            return cols;
        },

        setGridColumnsOrder: function (columns, tempColumns, classNameColumns) {
            var trg = [], otherColumns = [];
            if (columns) {
                if (columns.length == 0 && classNameColumns) {
                    columns = classNameColumns
                }
                Ext.each(columns, function (c) {
                    var col = _.find(tempColumns, function (tc) {
                        return tc.dataIndex == c.dataIndex;
                    });
                    if (col) {
                        Ext.apply(col, c);
                        trg.push(col);
                    }
                });
                tempColumns.forEach(function (col) {
                    var c = _.find(columns, function (tc) {
                        return tc.dataIndex == col.dataIndex;
                    });
                    if (!c) {
                        trg.push(col);
                    }
                })

            } else {
                if (classNameColumns && classNameColumns.length > 0) {
                    trg = [].concat(classNameColumns);
                    trg.forEach(function (c) {
                        var ctrg = tempColumns.filter(function (tc) {
                            return tc.dataIndex == c.dataIndex;
                        });
                        if (ctrg.length > 0) {
                            Ext.applyIf(c, ctrg[0]);
                        }
                    })
                } else {
                    trg = [].concat(tempColumns);
                }
            }
            return trg;
        },


        getColorScale: function (baseColor) {
            function decimalToHex(d) {
                var hex = Number(d).toString(16);
                hex = "000000".substr(0, 6 - hex.length) + hex;
                return hex;
            }

            function colorLuminance(hex, lum) {
                // validate hex string
                hex = String(hex).replace(/[^0-9a-f]/gi, '');
                if (hex.length < 6) {
                    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
                }
                lum = lum || 0;

                // convert to decimal and change luminosity
                var rgb = "#", c, i;
                for (i = 0; i < 3; i++) {
                    c = parseInt(hex.substr(i * 2, 2), 16);
                    c = Math.round(Math.min(Math.max(0, c + (c * lum)), 255)).toString(16);
                    rgb += ("00" + c).substr(c.length);
                }

                return rgb;
            }

            var bc = typeof baseColor === 'string' ? baseColor : decimalToHex(baseColor), mi = [(bc[0] != '#' ? '#' : '') + bc];
            for (var j = 1; j < 100; j += 5) {
                mi.push(colorLuminance(bc, -j * 0.01));
                mi.splice(0, 0, colorLuminance(bc, -j * 0.01));
            }
            return mi;

        },
        firstToLower: function (t) {
            if (t.length <= 1) {
                return t.toLowerCase();
            } else {
                return t.substring(0, 1).toLowerCase() + t.substring(1);
            }
        },


        getColumnText: function (field, key) {
            var fld = top.tools.Util.firstToLower(field),
                texts = key ? STRINGS.get(key) : null,
                text = fld;
            if (texts && typeof langOpt !== 'string') {
                text = texts[fld];
            }
            if (text === fld) {
                text = STRINGS.get(fld)
            }
            if (!text) {
                text = field;
            }
            return text;
        },

        getUUID: function () {
            var d = new Date().getTime(),
                uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
                    var r = (d + Math.random() * 16) % 16 | 0;
                    d = Math.floor(d / 16);
                    return (c == 'x' ? r : (r & 0x3 | 0x8)).toString(16);
                });
            return uuid;
        },


        request: function (url, timeout) {
            return new Ext.Promise(function (resolve, reject) {
                var xhr = new XMLHttpRequest();
                if (!('withCredentials' in xhr)) xhr = new XDomainRequest(); // fix IE8/9
                //xhr.withCredentials = true;
                xhr.ontimeout = function () {
                    reject();
                }
                xhr.open('GET', url, true);
                xhr.timeout = timeout || 5000;
                xhr.onload = function (req) {
                    resolve(req);
                }
                xhr.onerror = function () {
                    reject();
                }

                xhr.send();
            })
        },
      toDate: function(dateText) {
        var ar = dateText.split('T'),
           dates = ar[0].split('-'),
           times = ar[1].split('.').shift().split(':');
           day = new Date(dates[0], parseInt(dates[1]) - 1,  dates[2],
            times[0], times[1], times[2]);
        return day;
      },
      getAttr: function(attrName, str) {
        const regex = new RegExp(attrName+'="([^"]+)"',"m");
        var m = str.match(regex);
        return m ?  m[1]: '';
      }
    }
});
