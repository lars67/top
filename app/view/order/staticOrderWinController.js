Ext.define('top.view.order.staticOrderWinController', {
  extend: 'Ext.app.ViewController',
  alias: 'controller.order-staticorderwin',

  getSnapshot: function () {
    var me = this;
    return this.getView().getSnapshot({
      record: me.record
    });
  },

  afterRenderHandler: function () {
    var me = this,
      view = me.getView(),
      viewModel = me.getViewModel(),
      ows_vol = me.ows_vol,
      ows_price = me.ows_price;
    $(ows_vol).css("text-align", "right");
    $(ows_price).css("text-align", "right");
    $(ows_vol).number(true, 2);
    $(ows_price).number(true, 2);
    me.setVolPrice();
    $(ows_price).focus(function () {
      me.stopPriceSet(true);
    });
    $(ows_vol).keyup(function () {
      me.changeVolPrice();
    });
    $(ows_price).keyup(function () {
      me.changeVolPrice();
    });
  },

  init: function () {
    var me = this;
    me.closing = false;
    var view = this.getView(),
        viewModel = this.getViewModel();
    me.oldPrice = -1;
    me.oldVol = -1;
    me.isSell = false;
    me.stopPrice = false;
    me.sent = false;
    me.sending = false;
    me.orderId = null;
    me.serverService = view.serverService;
    me.record = view.record;
    me.filledOrder = "";
    me.filledVolume = 0;
    me.queueAnswers = [];
    me.ows_vol = "#" + view.ows_vol + "-inputEl";
    me.ows_price = "#" + view.ows_price + "-inputEl";

    view.on('afterrender', function onRendered() {
      view.un('afterrender', onRendered);
      fillForm();
    });
    WINDOWSMNG.on('marketgrid_row_change', me.marketgridRowChange, me);
    WINDOWSMNG.on('symbol_row_subscription', me.symbolRowSubscription, me);

    viewModel.set("noRecord", !me.record || !me.record.Symbol);

    viewModel.set('labelBuy', STRINGS.get("buy"));
    viewModel.set('labelSell', STRINGS.get("sell"));
    viewModel.set('labelSend', STRINGS.get("send"));
    viewModel.set('tipPrice', STRINGS.get("price"));
    viewModel.set('tipVolume', STRINGS.get("volume"));
    me.ordersData = CONTROLLER.fix.orders;
    me.ordersData.on('order', me.onOrderTradeData, me);
    me.ordersData.on('trade', me.onOrderTradeData, me);


    function fillForm() {
      var tifs = me.lookupReference('tifs_combo');
      me.lookupReference('orderType').setStore(me.createStore(viewModel.data.orderTypes));
      tifs.setStore(me.createStore(viewModel.data.tifsShort));
      me.setTickerStyle();
      me.stopPriceSet(me.stopPrice);
    }
  },

  onOrderTradeData : function(data) {
    var me = this, isCurrent = false,
      isTrade = data.msg.hasOwnProperty(828);
    me.setSending(false);
    if (isTrade && Array.isArray(data.msg[552])) {
      isCurrent = data.msg[552].find(function(m) {
        return  m[37] != 0 && m[37] == me.orderId;
      })
    } else {
      isCurrent = me.sendedNord == data.msg[11];
    }

    if (isCurrent) {
      //  me.setTickerSendStyle('Sent. Status: ' + status);
      if (isTrade) { //isTrade
        var tradeText = (data.Side == "1" ? "Bought " : "Sold ") +data.msg[32] + " " + this.getCountryImage() + data.msg[55] + " at a price " + data.msg[31] + " " + me.filledOrder;
        this.startMarquee(tradeText, true);
      } else {//order
        if ( data.msg[37] &&  data.msg[37] != 0) {
          me.orderId = data.msg[37];
        }
        if (data.msg[39] == 2) { //Filled
          me.filledOrder = " filled 100%";
        } else if (data.msg[39] ==  1) {
          var p =  (data.msg[38] > 0 ?  Math.round(100 - 100 * (data.msg[151] / data.msg[38])) : 0);
          me.filledOrder =  Ext.String(" filled {0}%, outstanding {1}", p, data.msg[151]);
        }
        $(".static-order-ticker").text("Sent. State " + CONTROLLER.fix.getFieldEnumValue(39, data.msg[39], true));
      }
    }

  },

  onCloseFunc: function () {
    var me = this, view = me.getView();
    me.isStopped = true;
    me.ordersData.un('order', me.onOrderTradeData, me);
    me.ordersData.un('trade', me.onOrderTradeData, me);
  },


  createStore: function(data) {
    // The data store holding the states; shared by each of the ComboBox examples below
    return Ext.create('Ext.data.Store', {
      autoDestroy:true,
      model:'top.model.lvCombo',
      data:data
    });
  },



  marketgridRowChange : function(rowObj, id){
    var me = this,
        viewModel = this.getView().getViewModel();
    me.record = rowObj.record;
    me.stopPrice = false;
    me.sent = false;
    me.oldPrice = -1;
    $(me.ows_vol).val(SETTINGS.general.defaultVolume);
    if (me.record && me.record.Symbol &&  me.record.security) {
      me.setVolPrice();
      viewModel.set("noRecord", false);
    } else {
      $(".static-order-ticker").html('');
      viewModel.set("noRecord", true);
    }
  },

  symbolRowSubscription: function(changes){
    this.setVolPrice();
  },

  sendOrder1: function () {
    var me = this,
        buyOrSell = me.isSell ? "S" : "B";
    viewModel = me.getViewModel(),
        exs = viewModel.get('exchange'),
        secObj =  me.lookupReference('exchange').selection && me.lookupReference('exchange').selection.data ||
            me.record.security;

    if (secObj.exchange && me.record.security && !secObj.server){//default pair exs server
      secObj = me.lookupReference('exchange').store.data.findBy(function(item){
        return item.data.exchange +' ' +item.data.server == secObj.exchange;
      });
      if(!secObj) {
        Ext.Msg.alert('Problem', 'Can\'t find security  for current symbol');
      } else if (secObj.data){
        secObj = secObj.data;
      }
    }

    if (!me.record.security && !secObj[22] &&  !secObj[48]) {
      secObj = me.lookupReference('exchange').store.data.findBy(function(item){
        return item.data.exchange == secObj.exchange;
      });
      if(!secObj){
        Ext.Msg.alert('Problem', 'Please select Security  for current symbol');
        return;
      }
    }
    me.orderId = '';
    if (secObj && secObj[22] &&  secObj[48]) {

      doSend(secObj);
    } else {
      Ext.Msg.alert('Problem', 'Security info unknown for current symbol/exchange');
    }
    me.setSending(true);


    function doSend(sec) {
      var  dt = new Date();


      me.setTickerSendStyle('Sending');
      me.nord = localStorage[WINDOWSMNG.wsname + 'nord'] || 0;
      me.nord++;
      localStorage[WINDOWSMNG.wsname + 'nord'] = me.nord;
      me.sendedNord = me.nord + "_" + (1 + dt.getMonth()) + "_" + dt.getDate();
      var msg = {
        35: 'D',
        //   21:viewModel.get('handlInst'),//21
        55: me.record.Symbol,//55
        11: me.sendedNord,
        54: buyOrSell == 'B' ? 1 : 2,//54
        59: viewModel.get('tif'),//59
        40: viewModel.get('type'),//40
        60: top.service.FixWSClient.getUTCTimeStamp(),
        44: $(me.ows_price).val(),//44
        15: sec[15],//'EUR',
        22: sec[22],//4,
        48: sec[48],//'NL0000238301',
        100: sec.exchange,//exs,//'XTRA',
        528: 'A',
        38: $(me.ows_vol).val()//38,

      }
      var fix = CONTROLLER.fix.getSession(secObj.server);
      if(fix && fix.connected) {
        fix.send(msg);
        //    me.getView().up('window').close();
        me.setTickerSendStyle('Sent');
      } else {
        CONTROLLER.showNotification('', 'FIX Server ' + fix.sessionName, 'Error in connection establishment', 5000)
      }
    }
  },

  startMarquee: function(tradeText, asHtml) {
    var me = this, ticker = $(".static-order-ticker");
    if (ticker.hasClass("static-order-marquee")) {
      if (me.lastTradeText != tradeText){
        this.queueAnswers.push(tradeText);
      }
    } else {
      var newTicker = ticker.clone(true);
      ticker.before(newTicker);
      $(".static-order-ticker:last").remove();
      ticker = newTicker;
      ticker.on('webkitAnimationEnd animationend' , function(event){
        me.animationEnd(this, asHtml);
      });
      ticker.addClass("static-order-marquee")
      /*.css("backgroundImage", "url(/Images/Flags/150x50/Canada.png)")
       .css("background-repeat", "no-repeat")
       .css("background-position", "left center")
       .css("padding-left","50px")*/
      if (asHtml)  {
        ticker.html(tradeText)
      } else {
        ticker.text(tradeText);
      }
      me.lastTradeText = tradeText;

    }
  },
  animationEnd: function(orderTicker, asHtml){
    $(orderTicker).removeClass("static-order-marquee");
    if (this.queueAnswers.length > 0){
      this.startMarquee(this.queueAnswers.pop(), asHtml);
    }
  },

  setSending: function(yes){
    var me = this;
    if (me.sending !== yes) {
      me.sending= yes;
      me.lookupReference("sellBtn").setDisabled(yes);
      me.lookupReference("buyBtn").setDisabled(yes);
      me.lookupReference("sendBtn").setDisabled(yes);
      me.sent = !yes;
    }
  },

  getCountryImage: function (){
    return  this.record  && this.record.country ? " <image src='/Images/Flags/16x16/"+this.record.country.replace(" ", "-")+
    ".png'  onError='this.style.display = \"none\";' style='width: 20px; height: 20px; vertical-align: middle;'/> " : " ";
  },


  setVolPrice: function(skipSetPrice) {
    var me = this,
        viewModel = me.getViewModel();
    if (me.record && me.record.Symbol && me.record.security) {
      me.setPrice();
      var symbolExchanges = CONTROLLER.fix.getSecurity(me.record.Symbol);
      if (!Array.isArray(symbolExchanges)) {
        symbolExchanges.then(function(){
          me.setVolPrice(skipSetPrice);
        });
      } else {
        if (symbolExchanges.length > 0) {
          me.lookupReference('exchange').setStore(me.createStore(symbolExchanges));
        }
      }
      var exs = me.record.StockExchange;
      if (!exs && me.record.security){
        exs = me.record.security.exchange;
      }
      viewModel.set('exchange', exs+' '+ me.record.security.server);


      me.getView().up('window').setTitle(me.record.Symbol);//+ " Bid: " + me.toNumber(me.record.Bid) +
      //    "  Ask: " +me.toNumber(me.record.Offer) + "  Last: " + me.toNumber(me.record.Last));
      var exs = me.record.StockExchange;
      if (!exs && me.record.security){
        exs = me.record.security.exchange;
      }
    } else {
      viewModel.set('exchange', '');
      $(".static-order-ticker").html = '';
    }
  },

  toNumber: function(v) {
    return  $.number(v, 2);
  },
  processBrokenImages: function () {
    $("#static-order-ticker img").error(function (){
      $(this).hide();
    });
  },
  setPrice: function () {
    var me = this, vol = SETTINGS.general.defaultVolume,
        price = me.record ? (me.isSell ?  me.record.Offer : me.record.Bid) : 0,
        oper = me.isSell ? "Sell" : "Buy";
    if (!me.sending && !me.sent){
      if(!me.stopPrice){
        $(me.ows_price).val(price);
        $(me.ows_vol).val(vol);
      } else {
        price = $(me.ows_price).val();
        vol = $(me.ows_vol).val();
      }
      if (me.oldPrice !== price || me.oldVol !== vol ) {
        me.oldPrice=price;
        me.oldVol=vol;
        $(".static-order-ticker").html(me.record && me.record.Symbol ?
            Ext.String.format('{0} {1}{2}{3},',
                oper, me.toNumber(vol), me.getCountryImage(), (me.record ? me.record.Symbol : "") +" @ " +me.toNumber(price)) : '');
      }
    }
  },


  stopPriceSet: function(stop) {
    this.stopPrice = stop;
    this.filledOrder = "";
    this.filledVolume = 0;
    $(me.ows_price).removeClass('buyBtn').removeClass('sellBtn');
    if(!stop) {
      $(me.ows_price).addClass(this.isSell ? 'sellBtn' : 'buyBtn');
    }
    if (this.sent) {
      this.sent = false;
      me.oldPrice = -1;
    }
  },

  clickPrice: function (){
    if(this.stopPrice) {
      this.stopPriceSet(false);
    }
  },
  setTickerStyle: function () {
    $(".static-order-ticker").removeClass('buyColor').removeClass('sellColor');
    $(".static-order-ticker").addClass(this.isSell ? 'sellColor' : 'buyColor');
  },
  setTickerSendStyle: function(state) {
    $(".static-order-ticker").text(state);
  },
  toggleOrderSell: function(btn, pressed) {
    this.stopPriceSet(false);
    if (pressed) {
      this.isSell = pressed;
      this.setTickerStyle();
      this.setVolPrice();
    }
  },

  toggleOrderBuy: function(btn, pressed) {
    this.stopPriceSet(false);
    if (pressed) {
      this.isSell = !pressed;
      this.setTickerStyle();
      this.setVolPrice();
    }
  },

  changeVolPrice : function (){
    if (this.sent) {
      this.sent = false;
      me.oldPrice = -1;
    }
    this.setPrice();
  },

  onCloseFunc: function () {
    me.closing = true;
    WINDOWSMNG.un('marketgrid_row_change', this.marketgridRowChange, this);
    WINDOWSMNG.un('symbol_row_subscription', this.symbolRowSubscription, this);
  }


});
