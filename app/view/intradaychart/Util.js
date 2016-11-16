Ext.define('top.view.intradaychart.Util',
    {
      statics: {

        addHighchartEventHandlers: function(){
          var me = this,
              timerID;

          function clearTimer() {
            if (timerID){
              clearInterval(timerID);
            }
          }

          Highcharts.addEvent(me.chart.container, 'mousedown', function (e){
            if(me.lineHover){
              console.log('lineHover'+e.pageY);
              me.lineHoverDragged=true;
              me.currentOrder.redrawPlotLine(e.pageY);
              me.currentOrder.activateBack(false);
              me.chart.mouseIsDown = false;
              clearTimer();
              setInterval(function() {

                if (me.lastNewValue != me.currentOrder.newValue || me.lastNewVolume != me.currentOrder.newVolume){
                  me.lastNewValue = me.currentOrder.newValue;
                  me.lastNewVolume = me.currentOrder.newVolume
                  WINDOWSMNG.fireEvent('lineorder_change', me.currentOrder.getOrder(), me.lastNewValue, me.lastNewVolume,me);
                  console.log('$$$new Value=' + me.currentOrder.newValue);
                }
              }, 300);
            }
          })


          Highcharts.addEvent(me.chart.container, 'mousemove', function (e) {
            //console.log('mousemove '+me.lineHover+' '+me.lineHoverDragged);
            if(me.lineHoverDragged){
              //console.log('lineHoverDragged'+e.pageY);
              var yAxis = me.chart.yAxis[0];//.axis;
              //me.currentLineOrder.moveCenter(e.pageY);
              me.currentOrder.redrawPlotLine(e.pageY);
              me.chart.mouseIsDown = false;
            }
          })

          Highcharts.addEvent(me.chart.container, 'mouseup', function (e) {
            if(me.lineHoverDragged){
              //console.log('mouseUp');
              me.chart.mouseIsDown = false;
              me.lineHoverDragged=false;
              me.currentOrder.activateBack(true);
              clearTimer();
              console.log('$$$$$$$$$$$$$$$new Value=' + me.currentOrder.newValue);
            }
          })
        },

        dateFromISO8601:function dateFromISO8601(isostr) {
          var parts = isostr.match(/\d+/g);
          return new Date(parts[0], parts[1] - 1, parts[2], parts.length >=3 ?  parts[3] : 0,
              parts.length >= 4 ? parts[4] : 0, parts.length >= 5 ? parts[5] : 0);
        }

        ///

      }
    });