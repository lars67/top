Ext.define('top.service.PSObserver', {

  constructor: function (config) {
    var me = this;
    me.initConfig(config);
    me.observers = {};
    me.trades = [];
    me.init()
  },
  init: function() {
    var me = this;
    if (CONTROLLER.getPSService().dataServerReady){
      me.start();
    } else {
      Ext.defer(function(){me.init()}, 200)
    }

  },
  start:function () {
    var me = this;
     me.TRADES = Math.random().toString(36).substr(2);
    //$!CONTROLLER.getPSService().init(function (service) {
    CONTROLLER.getPSService().sendCommand('TRADES', {}, {
      one: true, decode: true, handler: function (data) {
        if (typeof data === 'string') {
          me.trades = [];
        } else {
          console.log('TRASES LOADED', data.length);
          me.trades = data
          Object.keys(me.observers).forEach(function (key) {
            var observer = me.observers[key];
            if (observer && observer.callback) {
              me.loadData(observer);
            }
          });
        }
      }
    });
    //$! });
    WINDOWSMNG.on('ps_command_add_trade', function () {
      setTimeout(function () {
        me.request();
      }, 1000);
    })
  },
  isParamsChanged: function (obj1, obj2) {
    return JSON.stringify(obj1) !== JSON.stringify(obj2);
  },
  getDate: function (date) {
    return date ? date.split('T').shift() : '0';
  },
  filterData: function (filters) {
    console.log('filters ', filters);
    var me = this;
    if (filters) {

      var filtertsTS =  Object.keys(filters).filter(function(k){ return k.startsWith('ts') && filters[k]})
          .map(function(k){ return k.slice(2)})
      var filtertsTT =  Object.keys(filters).filter(function(k){ return k.startsWith('tt') && filters[k]})
          .map(function(k){ return k.slice(2)})
      var baseKeys = Object.keys(filters).filter(function(k){return !k.startsWith('ts') && !k.startsWith('tt') })
      var isLookup = baseKeys.includes('portfolio') || baseKeys.includes('underlying');
      var data = me.trades.filter(function (item) {
        var o = baseKeys.every(function (key) {
          if (key === 'from' ) {
            return isLookup ? true : me.getDate(item.trade_time) >= filters[key]
          } else {
            return item[key] === filters[key]
          }
         })
        return o;
      });
      if (!isLookup) {
        data = data.filter(function(item){
          return filtertsTS.includes(item.state) &&
              filtertsTT.includes(item.type)
        });
      }

      return data
    } else {
      return me.trades;
    }

  },
  loadData: function (observer) {
    var me = this;
    observer.callback(me.filterData(observer.params));
    //observer.timer = setTimeout(function(){
    //  me.request(observer);
    //}, observer.delay);
  },
  request: function () {
    var me = this;
    //CONTROLLER.getPSService().sendCommand('TRADES',{from: Ext.util.Format.date(me.lastRequestDate,'Y-m-dTH:i:s')}, {
    CONTROLLER.getPSService().sendCommand('TRADES', {}, {
      one: true, decode: true, handler: function (data) {
        if (typeof data === 'string') {
          me.trades = [];
        } else {
          me.trades = data
        }
        Object.keys(me.observers).forEach(function (key) {
          var observer = me.observers[key];
          if (observer && observer.callback) {
            me.loadData(observer);
          }
        });
      }
    });
    me.lastRequestDate = new Date();
  },
  add: function (key, params, callback, delay) {
    this.observers[key] = {params: params, callback: callback, delay: delay};
    this.loadData(this.observers[key]);
  },
  update: function (key, params) {
    var observer = this.observers[key];
    if (observer) {
      observer.timer && clearTimeout(observer.timer);
      if (!this.isParamsChanged(observer.params, params)) {
        observer.callback([]);
      }
      Ext.apply(observer, {params: params});
      this.loadData(observer);
    } else {
      throw new Error('ERR.PSObserver ' + command + ' is absent');
    }
  },
  pause: function (command) {
    //var observer = this.observers[command];
   /// if (observer) {
   ///   observer.timer && clearTimeout(observer.timer);
    ///}
  },
  resume: function (command) {
    //var observer = this.observers[command];
    //if (observer) {
    //  observer.timer && clearTimeout(observer.timer);
    //  this.request(this.observers[command]);
    //}
  },
  remove: function (command) {
    var observer = this.observers[command];
    if (observer) {
      observer.timer && clearTimeout(observer.timer);
      observer.callback = null;
    }
    delete this.observers[command];
  }


});

