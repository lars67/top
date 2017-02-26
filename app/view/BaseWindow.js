Ext.define('top.view.BaseWindow', {
    extend: 'Ext.window.Window',
    maximizable:true,
    snap : 50,
    stoppedOperation : true,
   // shadow : false,
    initComponent:function() {
        var meWin = this,
            del = 12,
            wins = [], xLines=[], yLines=[];

        function getWindowsXY(){
            var zmgr = meWin.zIndexManager;
            wins = [];
            xLines=[];
            yLines=[];
            if (zmgr) {
                zmgr.eachTopDown(function (comp) {
                    if (comp.isWindow && !comp.hidden) {
                        if (meWin.id!=comp.id && comp.id.indexOf('-ghost')<0){
                            xLines.push({left:comp.getX(), right:comp.getX()+comp.getWidth()});
                            yLines.push({top:comp.getY(), bottom:comp.getY()+comp.getHeight()});
                        }

                    }
                });
            }
        }

        this.callParent(arguments);
        Ext.defer(function () {
             function process(resizer, trg){
                if (resizer.resizeTracker.proxy) {
                    getWindowsXY();
                    var reg = resizer.resizeTracker.activeResizeHandle.region;
                    Ext.each(xLines, function (xl) {
                        if (reg == 'west'){
                            if (Math.abs(resizer.resizeTracker.lastX - xl.right) < del) {
                                trg.setX(xl.right+1);
                                return false;
                            } else if (Math.abs(resizer.resizeTracker.lastX - xl.left) < del) {
                                trg.setX(xl.left - 1);
                                return false;
                            }
                        } else if (reg == 'east') {
                            if (Math.abs(resizer.resizeTracker.lastXY[0] - xl.right) < del) {
                                trg.setWidth(xl.right - meWin.getX()+2);
                                return false;
                            } else if (Math.abs(resizer.resizeTracker.lastXY[0] - xl.left) < del) {
                                trg.setWidth(xl.left - meWin.getX());
                                return false;
                            }
                        } else if (reg == 'north') {
                            if (Math.abs(resizer.resizeTracker.lastY - xl.top) < del) {
                                trg.setY(xl.top);
                                return false;
                            } else if (Math.abs(resizer.resizeTracker.lastY - xl.bottom) < del) {
                                trg.setY(xl.bottom);
                                return false;
                            }
                        }
                    });
                }
            }
            if (meWin.resizer){
                meWin.resizer.on('resize', function(resizer, newWidth, newHeight, e){
                    process(resizer, meWin);
                });

                meWin.resizer.on('resizedrag',function( resizer, newWidth, newHeight, e){

                    process(resizer, resizer.resizeTracker.proxy);
                })
            }
            meWin.dd.onDrag = function(e) {
                var me = this,
                    comp = (me.proxy && !me.comp.liveDrag) ? me.proxy : me.comp,
                    offset = me.getOffset(me.constrain || me.constrainDelegate ? 'dragTarget' : null);
                var l = me.startPosition[0] + offset[0], r = l + comp.getWidth(),
                    t = me.startPosition[1] + offset[1], b = t + comp.getHeight();
                getWindowsXY();
                Ext.each(xLines, function(xl){
                    if ( Math.abs(l - xl.right) < del){
                        offset[0] = xl.right+1 - me.startPosition[0];
                        console.log('  change offset'+offset[0]);
                        return false;
                    } else if ( Math.abs(r - xl.left) < del ){
                        offset[0] = xl.left - 1 -  me.startPosition[0]- comp.getWidth();
                        console.log('  change offset'+offset[0]);
                        return false;
                    } else if ( Math.abs(l - xl.left) < del){
                        offset[0] = xl.left - me.startPosition[0];
                        return false;
                    } else if ( Math.abs(r - xl.right) < del){
                        offset[0] = xl.right -  me.startPosition[0]- comp.getWidth();
                        return false;
                    }
                });
                Ext.each(yLines, function(yl){
                    console.log(t+'-'+b+' : '+yl.top+'-'+yl.bottom+':'+Math.abs(b - yl.top) +' '+Math.abs(t - yl.bottom));
                    if ( Math.abs(b - yl.top) < del){
                        offset[1] = yl.top - 1 - me.startPosition[1] - comp.getHeight();
                        console.log('  y change offset'+offset[1]);
                        return false;
                    } else if ( Math.abs(t - yl.bottom) < del){
                        offset[1] = yl.bottom + 1 -  me.startPosition[1];
                        console.log('  y change offset'+offset[1]);
                        return false;
                    }
                });
                comp.setPagePosition(me.startPosition[0] + offset[0], me.startPosition[1] + offset[1]);

            }
        }, 1000, meWin);
    },

    onWindowResize: function() {
        var me = this,
            sizeModel;

        if (me.maximized) {
            me.fitContainer();
        } else {
            sizeModel = me.getSizeModel();
            if (sizeModel.width.natural || sizeModel.height.natural) {
                me.updateLayout();
            }
            //	me.doConstrain();
        }

    },
});
