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
        toQueryParams:function(obj) {
            var str = [];
            for(var p in obj){
                if (obj.hasOwnProperty(p)) {
                    str.push(encodeURIComponent(p) + "=" + encodeURIComponent(obj[p]));
                }
            }
            return str.join("&");
        },
        getYMDDate: function (s) { //get Date from Yahoo format 2014-06-19
            var ar= s.split('-'),
                d = new Date(ar[0], ar[1], ar[2]);
            return d.getTime();
        },
        toLen:function(s, len, append){
            append = append ||'0';
            len = len || 2;
            s = "" + s;
          while(s.length < len) {
              s=append+s;
          }
            return s;
        },
        timeNow:function(){
            var d = new Date();
            return top.tools.Util.toLen(d.getHours())+":"+ top.tools.Util.toLen(d.getMinutes())+":"+
                top.tools.Util.toLen(d.getSeconds())+":"+ top.tools.Util.toLen(d.getMilliseconds(), 3);
        },

        themePar: {},


        getTheme: function(cls, ccs) {

            function getStyle(className_) {

                var styleSheets = window.document.styleSheets;
                var styleSheetsLength = styleSheets.length;
                for(var i = 0; i < styleSheetsLength; i++){
                    var classes = styleSheets[i].rules || styleSheets[i].cssRules;
                    var classesLength = classes.length;
                    for (var x = 0; x < classesLength; x++) {
                        if (classes[x].selectorText == className_) {
                            var ret;
                            if(classes[x].cssText){
                                ret = classes[x].cssText;
                            } else {
                                ret = classes[x].style.cssText;
                            }
                            if(ret.indexOf(classes[x].selectorText) == -1){
                                ret = classes[x].selectorText + "{" + ret + "}";
                            }
                            return ret;
                        }
                    }
                }

            }


            var p =  top.tools.Util.themePar[cls];


            if(!p) {
                switch(cls){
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

        idg:0,
        getId:function(key){
            top.tools.Util.idg++;
            return (key || '') + top.tools.Util.idg;
        },

        getFixFieldEnum: function(tag, value){
            return _.find(CONTROLLER.serverFiles.fix.fix.fields.field, function(f){ return f._number == tag})
        },
        getFixFieldValue: function(tag, value){
            var ar = _.find(CONTROLLER.serverFiles.fix.fix.fields.field, function(f){ return f._number == tag});
            var val = _.find(ar, function(v){ return v._enum == value})
            return val ? val._description : value;
        },

        prepareGridColumns:function(columns){
            var c, cols = [];
            for (var j = 0; j < columns.length; j++) {
                c = {hidden:columns[j].hidden, dataIndex:columns[j].dataIndex, width: columns[j].width};
                if (!!columns[j].locked){
                    c.locked =columns[j].locked
                }
                cols[columns[j].fullColumnIndex] = c;
            }
            return cols;
        },

        setGridColumnsOrder: function(columns, tempColumns){
            var trg = [];
            if (columns){
                Ext.each(columns, function(c){
                    var col =  _.find(tempColumns, function(tc){
                        return tc.dataIndex == c.dataIndex;
                    });
                    if(col){
                        Ext.apply(col, c);
                        trg.push(col);
                    }
                });
            } else {
                trg = [].concat(tempColumns);
            }
            return trg;
        }




    }
});
