Ext.define('top.view.intradaychart.lineOrder', {
//addLineOrder: function(base, o, needScale, oMin, oMax){
  constructor : function(base, o, needScale, oMin, oMax){
    var timerBack = 0,
        plotline,
        me = this,
        holder = Ext.get(base.chartContainerName).parent(),
        lastAr2;
    function lineOL(chart, priceValue, volume, click, contextMenu, mouseover, mouseout) {
     function setEvents(obj, withMenu){
        if (withMenu) $(obj.element).on('contextmenu', contextMenu);
        $(obj.element).on('mouseover', mouseover)
            .on('mouseout', mouseout);
      }
      //--/
      var group,  sendBtn, cancelBtn,  path, vol, price;
      function toText(o) {
        var s= '';
        Ext.iterate(o, function(key, val) {
          s+=key+":"+val+";";
        });
        return s;
      }
      this.getVolume = function() {
        return  vol.getValue();
      }
      this.getPrice = function() {
        return  price.getValue();
      }
      function input(x, y, text, style, onChange, onEnter){
        var styleDef = {width:'70px', height:'16px', position: 'absolute', padding:0, margin:0, 'text-align':'right',
          'padding-right':'3px', border:'1px solid gray'};
        if (style) Ext.apply(styleDef, style);
        var el = holder.createChild('<input type="text" style="'+toText(styleDef)+'" value="' + text + '"/>');
        $(el.dom).change(function(){
          onChange();
        });
        $(el.dom).number(true, 2);

        $(el.dom).keyup(function(){
          onChange();
        });
        $(el.dom).keypress(function( event ) {
          if ( event.which == 13 ) {
            //event.preventDefault();
            onEnter();
          }
        });
        el.dom.style.left = x + 'px';
        el.on('contextmenu', function(e) {
          e.preventDefault();
          contextMenu(e.browserEvent);
        });
        /*                    $(el.dom).mousedown(function(e){
         if( e.button == 2 ) {
         e.preventDefault();
         contextMenu(e);
         return false;
         }
         return true;
         });*/

        this.setY =function(y) {
          //$(el.dom).css("top",  (y - 12) + 'px');
          el.dom.style.top = (y -12) + 'px';
        }
        this.setText =function(text) {
          $(el.dom).val(text);
        }
        this.destroy =function() {
          el.remove();
        }
        this.getValue = function(){
          return $(el.dom).val();
        }
        this.setFocus = function() {
          $(el.dom).focus();
        }
        this.setY(y);

      }

      function informer(chart, volValue, priceValue, sendText, sendClick, cancelClick, fillColor) {
        var x0 = 1, y0 = 0, padY = 3, btnDy = 12,
            overColor =  o.TradeSide=="B" ? '#FF0000': '#FFFF00',
            fillColorInput = lighter(fillColor), changedBkg = grayer(fillColor) ;
        function lighter(c, l) {
          return c.replace(/0/g, l || 'A' );
        }
        function grayer(c, l, g) {
          return c.replace(/F/g, g || 'D').replace(/0/g, l || 'B' );
        }
        function showCancelButton(){
          if (!o.tradeFromChart && cancelBtn.styles.display == 'none' &&
              (parseInt(ol.newValue) != parseInt(o.Price) || parseInt(ol.newVolume) != parseInt(o.Volume))){
            cancelBtn.css({'display':'block'});
            path.attr({fill:changedBkg});
          }
        }
        group = chart.renderer.g()
            .attr({
              zIndex: 11
            })
            .add();
        setEvents(group, !o.tradeFromChart);
        vol = new input(x0+3, y0, volValue, {'background-color': fillColorInput},
            function(){
              self.newVolume =  vol.getValue();
              showCancelButton();
            },
            function() {
              me.redrawValue(self.newValue);
              price.setFocus();
            });
        var atText = chart.renderer.text(
            WINDOWSMNG.strings.get('at'),x0+75, y0)
            .attr({
              zIndex: 11
            }).add(group);

        price = new input(x0+93, y0, priceValue, {'background-color': fillColorInput},
            function(){
              self.newValue =  price.getValue();
              showCancelButton();
            },
            function() {
              me.redrawValue(self.newValue);
            });

        sendBtn = chart.renderer.button(sendText+ "  " , 170, y0-btnDy, sendClick,
            {r: 1, padding: 0,
              'stroke-width': 0,
              fill:  {color: 'rgba(255,255,255,0,1)',
                stops: []}
            })
            .attr({
              zIndex: 11
            })
            .add(group);

        var bbs = sendBtn.getBBox();
        //if (o.tradeFromChart) {
        cancelBtn = chart.renderer.text("x" ,  sendBtn.attr('x') + bbs.width + 12, y0)
            .attr({
              zIndex: 11
            })
            .css({color: 'gray',  fontSize: '14px', cursor: 'pointer'})
            .add(group);
        var isIE = /msie/i.test(navigator.userAgent) && !window.opera;
        $(cancelBtn.element).bind(isIE ? 'mouseover' : 'mouseenter', function () {
          cancelBtn.css({color:overColor});
        });
        $(cancelBtn.element).bind(isIE ? 'mouseout' : 'mouseleave', function () {
          cancelBtn.css({color:'gray'});
        });
        cancelBtn.on('click', cancelClick);
        cancelBtn.css({display: (o.tradeFromChart ? 'block' : 'none')});
        //}

        function calcHolder(){
          var
              b2 = sendBtn.getBBox(),
              x1 = x0,
              x2 = sendBtn.attr('x') + b2.width + 20,
              y1 =  b2.y-padY+2,
              y2 =  y1 + b2.height+padY,
              ar = ['M',  x1, y1, 'L', x2, y1, x2+ 10, Math.round((y1+y2)/2), x2, y2, x1, y2, 'Z'];
          return ar;
        };
        path = chart.renderer.path(calcHolder()).attr({fill:o.tradeFromChart ? changedBkg : fillColor ,
          'stroke-width': 1, stroke: 'gray', zIndex: 3}).add(group);
/////http://jsfiddle.net/PEZjq/26/

        this.move = function(x,y){
          if (group) {
            group.translate(x0,y);
            vol.setY(y);
            price.setY(y);
            showCancelButton();
          }
        }

        this.setText = function (t1, t2) {
          vol.setText(t1);
          price.setText(t2);
        }

        this.setPathBkg = function (bkg) {
          path.attr({fill:bkg || o.tradeFromChart ? changedBkg : fillColor });
        }

        this.clear = function(){
          if(timerBack!=0)
            clearTimeout(timerBack);
          try {
            vol.destroy();
            price.destroy();
            group.hide();
            group.destroy();//chart.renderer.remove(text);
          } catch(err) {};
        }

      }
      //--/


      var self = this, lastX, lastY;//,
      self.newValue = priceValue;
      self.newVolume = volume;
      var fillColor = o.TradeSide=="B" ? '#00FF00': '#FF0000';

      var info = new  informer(chart, volume, priceValue,
          WINDOWSMNG.strings.get(o.TradeSide=="B" ? 'Buy ': 'Sell'), click,
          function cancelClick() {
            if (o.PKID) {
              me.redrawValue(o.Price);
              self.newValue = o.Price;
              self.newVolume = o.Volume;
              info.setText(self.newVolume, self.newValue);
              if (!o.tradeFromChart){
                cancelBtn.css({'display':'none'});
                info.setPathBkg();
              }
            } else {
              self.clear();
              clearLine();
              WINDOWSMNG.fireEvent('lineorder_new-remove', o, base);
            }
          },
          fillColor);
      this.move = function(x,y){
        lastX = x; lastY = y;
        info.move(x, y);
      }
      this.moveCenter = function(x, y){
        self.move(0, y+3);
      }

      this.clear = function(){
        info.clear();
      }
      this.setText = function(t1, t2){
        info.setText(t1, t2);

      }
    }

    this.clear = function(){
      if (ol) {
        ol.clear();
      }
    }

    function clearLine(){
      var lineID = order ? 'lineID_'+order.PKID : 'lineID';
      $.each(yAxis.plotLinesAndBands, function(){
        if(this.id && this.id===lineID){
          this.destroy();
        }
      });
    }
    function getValByY(chart, y){

      var chartPosition = $(chart.container).offset(),
          yAxis= chart.yAxis[0],
          chartY = y - chartPosition.top,
          yy =  yAxis.top + yAxis.len - chartY - yAxis.minPixelPadding;
      //console.log(y+'$$$=>'+yAxis.translate(yy, true)+" "+ yy+" :"+yAxis.top +","+ yAxis.len +","+ chartY +","+ yAxis.minPixelPadding+","+chartPosition.top);
      return 	yAxis.translate(yy, true);
    }


    this.redrawPlotLine = function(yv){
      var chartPosition = $(base.chart.container).offset();
      me.newValue = ol.newValue = getValByY(base.chart,yv);
      clearLine();
      ol.moveCenter(0,yv-chartPosition.top);
      ol.setText( ol.newVolume, parseFloat(ol.newValue).toFixed(2));
      createLine(ol.newValue);

    }
    this.redrawValue = function(v){
      console.log("$redrawValue "+v);
      if (!v) {
        v = o.Value;
      }
      clearLine();
      createOrderLine(v);
      ol.setText(ol.newVolume, parseFloat(v).toFixed(2));
    }

    this.getOrder = function(){
      return o;
    }

    this.redrawTT = function(){
      if (plotline.svgElem) {
        var extr = yAxis.getExtremes ();
        if(plotline.svgElem.visibility && plotline.svgElem.visibility === "hidden") {
          ol.moveCenter(0,5000);
        } else if(plotline.svgElem.d ){
          var ar = plotline.svgElem.d.split(" ");
          console.log("$$$="+ar[2]+ " "+extr.max+" "+o.Price);
          if (lastAr2 !== ar[2]) {
            ol.moveCenter(0, parseInt(ar[2]));
            lastAr2 = ar[2]
          }
        }
      }
    }

    this.activateBack = function(isActivate, delay, revert){
      /*var me = this;
       if(timerBack) {
       clearTimeout(timerBack);
       timerBack = 0;
       if(!isActivate && !revert) {
       ol.newValue = o.Price;
       ol.newVolume = o.Volume;

       }
       }
       if(isActivate && !me.getOrder().tradeFromChart) {
       timerBack = setTimeout(function(){
       //console.log('$$$hide');
       clearLine();
       createOrderLine();
       ol.setText(o.Volume, parseFloat(o.Price).toFixed(2));
       timerBack = 0;

       WINDOWSMNG.fireEvent('lineorder_change', o,  o.Price, o.Volume, base);
       }
       , delay || 10000);
       }*/
    }

    function getPlotLinesObject(v, nord){
      return {
        value : v,
        color : o.TradeSide=="B" ? '#00FF00': '#FF0000',
        dashStyle : 'shortdash',
        zIndex: 3,
        width : 2,
        id:'lineID'+ (nord ? '_'+nord.PKID : '')

      }
    }

    function createLine(v) {
      var pl, plObj = getPlotLinesObject(v, o);
      if (plObj) {
        plotline = pl = 	yAxis.addPlotLine(plObj);
        if (pl && pl.svgElem) {
          pl.svgElem.element.onmouseout =  function(e) {
            console.log('out '+order.PKID);
            base.lineHover=false;
            base.overLineOrder = false;
            if(!base.lineHoverDragged)
              $(base.chart.container).css( 'cursor', 'default' );

          }

          pl.svgElem.element.onmouseover = function(e) {
            console.log('over '+order.PKID);
            base.lineHover = true;
            base.overLineOrder = true;
            base.currentOrder = me;
            $(base.chart.container).css( 'cursor', 'n-resize' );
          }
        }
      }
      return pl;
    }
//<rec PKId="1079" Type="1" BuyOrSell="2" State="2" Volume="100" FilledVolume="0" Premium="103.000000" Date="2013-08-08 07:54:51" ContractId="69696" CurrencyId="208" PortfolioId="302" Client="victor" Currency="DKK"/>

    function sendOrder(order, newPrice, newVolume){
      var req ={
        Gate:  order.Gate,
        Market:  order.Market,
        Symbol:  order.Symbol,
        Volume: newVolume,//order.Volume,
        Price:  newPrice,//ol.newValue,
        CurrencyId: order.CurrencyId,
        TransactionType: order.TransactionType
      }, oper;
      //Ext.MessageBox.show('TO DO send');
      if (timerBack!=0)
        clearTimeout(timerBack);

      if (order.PKID) {
        oper = "MODIFY_ORDER";
        req.PKID = order.PKID;
      } else {
        Ext.apply(req,	{
          BlackBox: order.BlackBox,
          Client: window.user_login,
          CurrencyId: order.CurrencyId
        });
        req.TradeSide = order.buyOrSell || order.TradeSide;
        if (order.TIF == 6) {
          req.ExpireDate = Ext.Date.format(me.lookupReference('validTill').getValue(), WINDOWSMNG.strings.get('dmy'))
        }
        oper = 'REGISTER_ORDER';
      }
     // WINDOWSMNG.serverService.sendCommand(oper, req, {one:true, handler: function onOrder(xml){
      //  var msg = Radarlite.Util.get_Msg(xml);
       // Radarlite.app.getController("Main").fireEvent('order_result', {result: !msg, isNew:false, msg:msg});
      //} });
    }


    function setScale(oPremiumMin, oPremiumMax){
      var extr = yAxis.getExtremes ();
      console.log('before setScale '+extr.min+' '+extr.max);
      var newMin = null;
      var newMax = null;
      if (oPremiumMin<=extr.min){
        newMin = oPremiumMin*0.98;
      }
      if (oPremiumMax>=extr.max){
        newMax = oPremiumMax*1.02;
      }
      if (newMin || newMax) {
        yAxis.setExtremes(newMin, newMax);
        var extr = yAxis.getExtremes ();
        console.log('after setScale '+extr.min+' '+extr.max);

      }

    }

    function createOrderLine(price){
      var pl = createLine(price || o.Price);
      if (pl && pl.svgElem) {
        var bb = pl.svgElem.getBBox();
        if (!ol) {
          ol = new lineOL(base.chart, parseFloat(order.Price).toFixed(2), order.Volume, function(){
                ol.newValue = parseFloat(ol.newValue).toFixed(2);
                me.activateBack(false, 0, true);
                if (order.PKID) {
                  /*Ext.MessageBox.prompt('Order Update', 'New Value:',function(btn, text){
                   if (btn == 'ok') {
                   ol.newValue = text;
                   sendOrder(order, ol.newValue);
                   } else {
                   me.activateBack(true, 100);
                   }
                   }, me, false,  ol.newValue);*/
                  sendOrder(order, ol.getPrice(), ol.getVolume());
                } else {
                  //order.Price = ol.newValue;
                  sendOrder(order, ol.getPrice(), ol.getVolume());
                  //WINDOWSMNG.recreateOneWindow('Radarlite.view.order.orderWin', {order:order, isChange: false});
                  ol.clear();
                  clearLine();
                  WINDOWSMNG.fireEvent('lineorder_new-remove', o, base);
                }

              },function showContextMenu(e){
                var menu = Radarlite.Util.getContextMenuOrder(order);
                menu.showAt([ e.clientX, e.clientY ]);
                base.overLineOrder = true;
                return false;
              },
              function(){
                base.overLineOrder = true;
              },
              function(){
                base.overLineOrder = false;
              });
        }
        ol.moveCenter(0, bb.y);
        originalY = bb.y;
      }

    }


    var me=this, yAxis= base.chart.yAxis[0],originalY, timerBack, order= o, ol;



    $.each(yAxis.plotLinesAndBands,function(){
      if(this.id==='lineID'+ (o ? '_'+o.PKID : '')){
        this.destroy();
      }
    });
    if (needScale) setScale(oMin, oMax);
    createOrderLine();
  }
});
////