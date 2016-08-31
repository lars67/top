Ext.define('top.view.option.OptionController', {
  extend: 'Ext.app.ViewController',
  alias: 'controller.option',

  mixins: {
    tabhelper : 'top.mixins.TabHelper'
  },
  tabsName: 'optiontabs',
  renameTabToSymbol: true,

  getSnapshot:function () {
    var me = this,
     //   cols = [],
        view = this.getView();
   // for (var j = 0; j < view.columns.length; j++) {
    //  cols.push({hidden:view.columns[j].hidden});
   // }
    return this.view.getSnapshot(
        {
          tabs : me.view.tabs ,
          //columns:cols
          // dynamic: me.dynamic,
          //   columns: cols,
          //  masterRowObj: me.masterRowObj
        });
  },
  init: function() {
    var me = this;
    me.mixins.tabhelper.init(me);
    me.pool = new ThreadPool(3);
    me.dbparamName = 'option';
    me.ds = Ext.create('top.view.option.DS', {processCallback: function(changes){
      console.log("----->%j", changes);
      if (me.requestedData) {
        me.view.setLoading(false);
        me.view.store.loadData(changes);
        me.requestedData = false;
        me.lookupReference('expirations').store.loadData(me.ds.expirationDates);
        me.lookupReference('expirations').setValue(me.ds.expirationDate);
        me.calc();
      }
    }});


    /* Ext.data.JsonP.request({

     url : 'https://query2.finance.yahoo.com/v7/finance/options/' + 'MSFT',
     params : {
     formatted:true,
     lang:'en-US',
     region:'US',
     date:'1472774400',
     straddle:true
     //&corsDomain=finance.yahoo.com
     },
     timeout:30000,
     success: function(result) {
     console.log("ok");
     //   callback(result);
     },
     failure: function(){
     console.log("not ok");
     // callback(null);
     }

     });*/


  },

  prepareGrid:function(){
    var me = this, view = me.view,
    model = me.getViewModel(),
    columns = [];

    function isHidden(nm, ind) {
      if (me.view.columns) {
        if (_.isObject(me.view.columns[0])) {
          return ind < me.view.columns.length  ? me.view.columns[ind].hidden : true;
        } else {
          return  me.view.columns.indexOf(nm) < 0
        }
      } else {
        return  model.visibleColumns.indexOf(nm) < 0;
      }
    }

    function getFields(flds) {
      var flds = model.fields.map(function(f){
        return f.name || f.dataIndex;
      });
      return flds;
    }


    for (var j = 0; j < model.fields.length; j++) {
      var t = "string";
      var col = {
        text: model.fields[j].name,
        dataIndex: model.fields[j].dataIndex,
        hidden: isHidden(model.fields[j].dataIndex, j),
        type: t,
        align :'right',
        width: 85
      }
      //if (Ext.isObject(me.defaultColumnsProp[me.fields[j]]))
      //  Ext.apply(col, me.defaultColumnsProp[me.fields[j]]);
      //if (view.config.columns)
      //  Ext.apply(col, view.config.columns[j])
      //if (t == 'float' || t == 'int')
      //  col.align = 'right';
      //if(t == 'float') {
        col.renderer = function (value, metaData, record, row, col, store, gridView) {
          return value ? value : '';
        }
      //}
      columns.push(col);
    }
    columns = top.tools.Util.setGridColumnsOrder(view.columns, columns);
    var putColumns = {text:'Put', columns:[]},
        callColumns = {text:'Call', columns:[]},
        all = [];
    columns.forEach(function(c){
      if (c.dataIndex.indexOf('put') == 0) {
        putColumns.columns.push(c);
        if (putColumns.columns.length == 1) {
          all.push(putColumns);
        }
      } else if (c.dataIndex.indexOf('call') == 0) {
        callColumns.columns.push(c);
        if (callColumns.columns.length == 1) {
          all.push(callColumns);
        }
      } else {
          all.push(c);
      }
    });
    view.columns = all;
    var modelName= 'optionModel' + Math.round(100000*Math.random());
    Ext.define(modelName, {
      extend:'Ext.data.Model', fields:getFields()
    });

    view.store = {
      model: modelName,
      data: [],
    };
  },

  lookupSymbolHandler:function (combo, record, eOpts) {
    var me = this;
    if (record.data){
      record.data.Symbol = record.data.symbol;
      me.record = me.view.record = record;
      me.requestData(record.data);
      combo.reset();
    }
  },

  beforequeryLookupSymbol:function(plan){
    plan.query = 'select * from html where url ="https://s.yimg.com/aq/autoc?query='+plan.query+'&callback=c&region=us&lang=en-US&page=1&start=0&limit=25"';
    console.log('plan.query '+plan.query);

  },

  marketgridRowChange: function (rowObj, id) {
    var me = this;
    if (!me.view.up('window') || !me.view.up('window').isVisible()) {
      return;
    }
    if (me.currentTab.dynamic){
      me.requestData(rowObj.record);
    }
    me.masterRecord = rowObj.record;
  },

  setDynamic:function(value, symbol){
    var me = this;
    me.currentTab.dynamic = value;

    if (value){
      if (me.masterRecord) {
        me.requestData(me.masterRecord);
      }
    }
  },

  setTitle:function(){
    var me = this,
        w = me.view.up('window');
    if (w) {
      w.setTitle('Options ' + ( me.record ? me.record.Symbol: ''));
    }
  },

  toggleOptionTab: function(container, button, pressed) {

    //console.log("User toggled the '" + button.text + "' button: " + (pressed ? 'on' : 'off'));
    if (pressed) {
      this.currentBtnTab = button;
      this.setTab(button.getText());
    } else {
      this.storeTab()
    }

  },

  setTab:function(tab) {
    var me = this;
    //tab - can be number - index in the me.tabs or
    if (typeof tab == 'string') {
      tab = _.findIndex(me.tabs, {name: tab});
    }

    me.storeTab();

    me.currentTab = me.tabs[tab];
    if (me.currentTab.record) {
      me.record = me.view.record = me.currentTab.record;
      me.view.symbol = me.currentTab.record.Symbol;
      me.requestData(me.view.record);
    } else if (me.currentTab.symbol){
      me.requestData(me.currentTab.symbol, me.currentTab.date);
    } else {
      me.record = me.view.record = me.currentTab.record;
      me.view.symbol = '';
      me.view.store.loadData([]);
      me.view.setLoading(false);
    }
    me.lookupReference('btnDynamic').setPressed(!!me.currentTab.dynamic);
  },

  storeTab: function(){
    var me = this;
    if (me.currentTab) {
      if (me.record){
        me.currentTab.record =  me.record;
        me.currentTab.symbol =  me.record.Symbol;

      }
      me.ds.stop();
      if (me.lookupReference('btnDynamic')) {
        me.currentTab.dynamic =  me.lookupReference('btnDynamic').pressed;
      }
    }
  },

  clear:function() {
    // this.storeTab();
    this.record = null;
    this.cleared = true;
  },

  renderHandler: function () {
    var me = this;
    me.setTab(0);

  },

  onCloseWin: function () {
    var me = this, view = me.getView();
    me.isStopped = true;
    me.ds.stop();
   // if (this.view.isWindowed) {
   //   WINDOWSMNG.un('marketgrid_row_change', me.marketgridRowChange, me);
   // }
   // if (view.up('window') && view.up('window').dd) {
   //   view.up('window').dd.removeListener('dragend', me.onWinDragEnd, me);
   // }
   // me.marketDataService.unsubscribe(me.onSubscribeBinded);
  },

  requestData: function (record, date) {
    var me = this;
    if (typeof record  == 'string') {
      me.view.symbol = record;
    } else {
      me.record = record;
      me.view.symbol = record.Symbol;
    }
    var tab = _.find(me.tabs, {name: me.currentTab.name});
    if (!me.currentBtnTab){
      me.currentBtnTab =  me.findTab(tab.name)
    }
    tab.name = me.checkNewName(me.view.symbol);
    tab.symbol = me.view.symbol;
    if (date) {
      tab.date = date;
    }
    me.currentBtnTab.setText(tab.name);

    me.view.setLoading(true);
    me.requestedData = true;
    me.setTitle();
    me.ds.getData(tab.symbol, tab.date);

  },

  selectExpiration:function(combo, record, eOpts) {
    var me = this;

    me.requestData(me.currentTab.symbol, record.data.value);
  },

  saveVolatilityYield:function (){
    var key = Ext.String.format('{0}_{1}', this.dbparamName, this.currentTab.symbol),
        v = this.lookupReference('volatility').getValue(),
        y = this.lookupReference('yield').getValue(),
        obj ={volatility:v, yield:y};
    DB.setParam(key, {key:key, data:obj});
    return obj;
  },

  onChangeVolatility:function (){
    var obj = this.saveVolatilityYield();
    if (this.inputData) {
      this.inputData.sigma = obj.volatility/100;
      if (!this.blocking) {
        this.recalc();
      }
    }
  },

  onChangeYield:function (){
    var obj = this.saveVolatilityYield();
    if (this.inputData) {
      this.inputData.r = obj['yield']/100;
      if (!this.blocking) {
        this.recalc();
      }
    }
  },

  recalc: function(cssSet) {
    //if (cssSet) {
     // this.prepareCSS();
    //}
    //this.colorScale = Radarlite.Util.getColorScale(this.baseColor);
    //this.usedDividend = this.viewparams.usedDividend
    //this.fillGrid();
  },

  setPriceValues : function(record) {
    var me = this;
    me.priceValues = [];
    me.priceNames = [me.baseValue];
    if (me.baseValue!= "Bid")me.priceNames.push('Bid');
    if (me.baseValue!= "Ask")me.priceNames.push('Ask');
    //if (me.baseValue!= "Own")me.priceNames.push('Own');
    if (me.baseValue!= "Last")me.priceNames.push('Last');
    Ext.each(me.priceNames, function(p, ind){
      me.priceValues.push({price:me.record[p], greeks: ind==0, field:p});
    });
  },

  calc: function (inputData, row, callback) {
    var me= this,
        r = row;

    function getFieldName(field, suffix){
      var t =  "theor";
      switch (field) {
        case "Bid":
          t += "b";
          break;
        case "Ask":
          t += "a";
          break;
        case "Last":
          t += "l";
          break;
        //case "Own":
        //  t += "o";
        //  break;
      }
      return t;
    }
    /*  var inputData= {
        K: 100,
        prices: [{field: "Last",  greeks: true,  price: 100}],
        r: 0.1,
        sigma: 0.25,
        time: 1,
      }

      inputData.usedDividend = false;//me.usedDividend;
      me.pool.run(me.BS, inputData)
        .done(function(result) {
            console.log('=> %j', result)
      for (var j=0; j< inputData.prices.length; j++ ) {
        var rj = result[j],
            fld = inputData.prices[j].field;  //input price name
        fldCall =	getFieldName(fld)
        if (inputData.prices[j].greeks){
          r.theor =   rj.call.price;
          r.Delta =   rj.call.delta;
          r.Gamma =   rj.call.gamma;
          r.Theta =   rj.call.theta;
          r.Vega =    rj.call.vega;
          r.Rho = 	rj.call.rho;
          r[fldCall] = r.theor;
          r.theorp =  rj.put.price;
          r.Deltap =  rj.put.delta;
          r.Gammap =  rj.put.gamma;
          r.Thetap =  rj.put.theta;
          r.Vegap =   rj.put.vega;
          r.Rhop = 	rj.put.rho;
          r[fldCall + 'p'] = r.theorp;
        } else {
          r[fldCall] = rj.call;
          r[fldCall + 'p']  = rj.put;
        }
      }
      if(callback) callback(r);
    });*/
},
  BS: function(data, done) {
    /*]
     data = {
     .K strike (exercise) price,
     .r interest rate
     .sigma volatility
     .time  time to maturity
     .prices: [{field: "Last",  greeks: true,  price: 100}],

     .dividends:[ {time:0.25, value:2.5}, {time:0.75, value:2.5}],
     .usedDividend: true
     */


      function CND(x) {
        var a1, a2, a3, a4, a5, k;
        a1 = 0.31938153, a2 = -0.356563782, a3 = 1.781477937, a4 = -1.821255978 , a5 = 1.330274429;
        if (x < 0.0)
          return 1 - CND(-x);
        else
          k = 1.0 / (1.0 + 0.2316419 * x);
        return 1.0 - Math.exp(-x * x / 2.0) / Math.sqrt(2 * Math.PI) * k
            * (a1 + k * (-0.356563782 + k * (1.781477937 + k * (-1.821255978 + k * 1.330274429))));

      }

      function cnd(x) {
        return Math.exp(-x * x / 2.0) / Math.sqrt(2 * Math.PI);
      }

      function test_option_price_black_scholes() {
        var S = 50, K = 50, r = 0.10,
            sigma = 0.30, time = 0.50;
        console.log(" Black Scholes  price = %j", option_price_black_scholes(S, K, r, sigma, time));
      };

      function option_price_black_scholes(S,       // spot (underlying) price
                                          K,       // strike (exercise) price,
                                          r,       // interest rate
                                          sigma,   // volatility
                                          time) {  // time to maturity
        //	S = 50, K = 50, r = 0.10,
        //		sigma = 0.30, time=0.50;
        var time_sqrt = Math.sqrt(time),
            d1 = (Math.log(S / K) + r * time) / (sigma * time_sqrt) + 0.5 * sigma * time_sqrt,
            d2 = d1 - (sigma * time_sqrt),
            CNDd1 = CND(d1),
            CNDd2 = CND(d2),
            cndd1 = cnd(d1),
            CNDd_2 = CND(-d2),
            CNDd_1 = CND(-d1),
            exprtime = Math.exp(-r * time),
            kte = K * time * exprtime;
        return {
          call: {
            price: S * CNDd1 - K * exprtime * CNDd2,
            delta: CNDd1,
            gamma: cndd1 / (S * sigma * time_sqrt),
            theta: -(S * sigma * cndd1) / (2 * time_sqrt) - r * K * exprtime * CNDd2,
            vega: S * time_sqrt * cndd1,
            rho: kte * CNDd2
          },
          put: {
            price: K * exprtime * CND(-d2) - S * CNDd_1,
            delta: -CNDd_1,
            gamma: cnd(d1) / (S * sigma * time_sqrt),
            theta: -(S * sigma * cndd1) / (2 * time_sqrt) + r * K * exprtime * CNDd_2,
            vega: S * time_sqrt * cndd1,
            rho: -kte * CNDd_2
          }
        }
      };

      function option_price_black_scholes_only_price(S,       // spot (underlying) price
                                                     K,       // strike (exercise) price,
                                                     r,       // interest rate
                                                     sigma,   // volatility
                                                     time, isCall) {  // time to maturity
        //	S = 50, K = 50, r = 0.10,
        //		sigma = 0.30, time=0.50;
        var time_sqrt = Math.sqrt(time), c, p
        exprtime = Math.exp(-r * time),
            d1 = (Math.log(S / K) + r * time) / (sigma * time_sqrt) + 0.5 * sigma * time_sqrt,
            d2 = d1 - (sigma * time_sqrt);
        c = S * CND(d1) - K * exprtime * CND(d2);
        p = K * exprtime * CND(-d2) - S * CND(-d1);
        //	console.log("$$$"+S+","+K+","+r+","+sigma+","+time+"=> "+c+" "+p);
        return {call: c, put: p};
      };

      /*		The algorithm used is Brent's algorithm as described in
       Numerical Recipes in C, pp. 359-362.*/

      var ITMAX = 100;
      var EPS = 3.0e-8; //Machine floating-point precision.
      var sigma_low = 0.00001;
      var sigma_high = 0.3;

      function zbrent(func, x1, x2, tol) {
        //Using Brent’s method, find the root of a function func known to lie between x1 and x2. The
        //root, returned as zbrent, will be refined until its accuracy is tol.
        function sign2(a, b) {
          return b >= 0 ? Math.abs(b) : -Math.abs(a);

        }

        var iter,
            a = x1, b = x2, c = x2, d, e, min1, min2,
            fa = func(a), fb = func(b), fc, p, q, r, s, tol1, xm;
        //if ((fa > 0.0 && fb > 0.0) || (fa < 0.0 && fb < 0.0))
        //console.log("Root must be bracketed in zbrent");
        fc = fb;
        for (iter = 1; iter <= ITMAX; iter++) {
          if ((fb > 0.0 && fc > 0.0) || (fb < 0.0 && fc < 0.0)) {
            c = a;// Rename a, b, c and adjust bounding interval
            fc = fa; //d.
            e = d = b - a;
          }
          if (Math.abs(fc) < Math.abs(fb)) {
            a = b;
            b = c;
            c = a;
            fa = fb;
            fb = fc;
            fc = fa;
          }
          tol1 = 2.0 * EPS * Math.abs(b) + 0.5 * tol; //Convergence check.
          xm = 0.5 * (c - b);
          if (Math.abs(xm) <= tol1 || fb == 0.0) return b;
          if (Math.abs(e) >= tol1 && Math.abs(fa) > Math.abs(fb)) {
            s = fb / fa;// Attempt inverse quadratic interpolation.
            if (a == c) {
              p = 2.0 * xm * s;
              q = 1.0 - s;
            } else {
              q = fa / fc;
              r = fb / fc;
              p = s * (2.0 * xm * q * (q - r) - (b - a) * (r - 1.0));
              q = (q - 1.0) * (r - 1.0) * (s - 1.0);
            }
            if (p > 0.0) q = -q; //Check whether in bounds.
            p = Math.abs(p);
            min1 = 3.0 * xm * q - Math.abs(tol1 * q);
            min2 = Math.abs(e * q);
            if (2.0 * p < (min1 < min2 ? min1 : min2)) {
              e = d; //Accept interpolation.
              d = p / q;
            } else {
              d = xm; //Interpolation failed, use bisection.
              e = d;
            }
          } else { //Bounds decreasing too slowly, use bisection.
            d = xm;
            e = d;
          }
          a = b; //Move last best guess to a.
          fa = fb;
          if (Math.abs(d) > tol1) //Evaluate new trial root.
            b += d;
          else
            b += sign2(tol1, xm);
          fb = func(b);
        }
        console.log("Maximum number of iterations exceeded in zbrent");
        return 0.0; // Never get here.

      }

      function option_price_implied_volatility_black_scholes(S, // spot (underlying) price
                                                             K,       // strike (exercise) price,
                                                             r,       // interest rate
                                                             option_price,   // option price(Bid, Ask)
                                                             time, isCall) {
        var time_sqrt = Math.sqrt(time),
            exprtime = Math.exp(-r * time);
        if (option_price < 0.99 * (S - K * exprtime)) { // check for arbitrage violations.
          return 0.0; // Option price is too low if this happens
        }
        ;

        function option_price_black_scholes_call_price(S,       // spot (underlying) price
                                                       K,       // strike (exercise) price,
                                                       r,       // interest rate
                                                       sigma,   // volatility
                                                       time) {  // time to maturity
          //	console.log("S="+S+" K="+K+" r="+r+" time="+time+" isCall="+isCall);
          var d1 = (Math.log(S / K) + r * time) / (sigma * time_sqrt) + 0.5 * sigma * time_sqrt,
              d2 = d1 - (sigma * time_sqrt);
          return S * CND(d1) - K * exprtime * CND(d2);
        }

        function option_price_black_scholes_put_price(S,       // spot (underlying) price
                                                      K,       // strike (exercise) price,
                                                      r,       // interest rate
                                                      sigma,   // volatility
                                                      time) {  // time to maturity
          var d1 = (Math.log(S / K) + r * time) / (sigma * time_sqrt) + 0.5 * sigma * time_sqrt,
              d2 = d1 - (sigma * time_sqrt);
          return K * exprtime * CND(-d2) - S * CND(-d1);
        };
        var fn = isCall ? option_price_black_scholes_call_price : option_price_black_scholes_put_price;
        return 100 * zbrent(function (sigma) {
              var o = fn(S,       // spot (underlying) price
                  K,       // strike (exercise) price,
                  r,       // interest rate
                  sigma,   // volatility
                  time);
              return o - option_price;
            }, sigma_low, sigma_high, 0.00001)
      }


//console.log("thread %j",data);
      var rez = [];
      for (var j = 0; j < data.prices.length; j++) {
        var price = data.prices[j],
            ajusted_price = price.price;
        if (data.usedDividend) {
          for (var i = 0; i < data.dividends.length; i++) {
            ajusted_price -= data.dividends[i].value * Math.exp(-data.r * data.dividends[i].time);
          }
        }
        if (price.greeks)
          rez[j] = option_price_black_scholes(ajusted_price, data.K, data.r, data.sigma, data.time);
        else if (price.volatility) {
          rez[j] = option_price_implied_volatility_black_scholes(ajusted_price, data.K, data.r, price.option_price, data.time, price.isCall)
        } else
          rez[j] = option_price_black_scholes_only_price(ajusted_price, data.K, data.r, data.sigma, data.time);
      }
      //console.log("thread done rez=%j",rez);
      done(rez);


}

});