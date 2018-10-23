Ext.define('top.service.PSObserver', {

  constructor: function (config) {
    this.initConfig(config);
    this.observers = {};
    CONTROLLER.getPSService().init(function () {
    });
  },

  isParamsChanged: function(obj1, obj2) {
      return JSON.stringify(obj1) !== JSON.stringify(obj2);
  },
  request: function (observer) {
    var me = this,
        params = observer.params.filter ? {} : observer.params.params;
    CONTROLLER.getPSService().sendCommand(observer.command, params, {
      one: true, decode: true, handler: function (data) {
        if (typeof data === 'string') {
          data = [];
        } else {
          var filter = observer.params.filter;
          if (filter) {
            data = data.filter(function(item){
              var o= Object.keys(filter).every(function(key){
                return item[key] === filter[key]
              })
              return o;
            });
          }
        }
        observer.callback(data);
        observer.timer = setTimeout(function(){
             me.request(observer);
        }, observer.delay);
    }});
  },
  add: function(command, params, callback, delay){
    this.observers[command] = {command:command, params:params, callback:callback, delay:delay};
  },
  update: function(command, params){
    var observer = this.observers[command];
    if (observer) {
      observer.timer && clearTimeout(observer.timer);
      if(!this.isParamsChanged(observer.params, params)) {
        observer.callback([]);
      }
      Ext.apply(observer, {params: params});
      this.request(this.observers[command]);
    } else {
      throw new Error('ERR.PSObserver '+ command+' is absent');
    }
  },
  pause: function(command){
    var observer = this.observers[command];
    if (observer) {
      observer.timer && clearTimeout(observer.timer);
    }
  },
  resume: function(command){
    var observer = this.observers[command];
    if (observer) {
     observer.timer && clearTimeout(observer.timer);
      this.request(this.observers[command]);
    }
  },
  remove: function(command){
    var observer = this.observers[command];
    if (observer) {
      observer.timer && clearTimeout(observer.timer);
      observer.callback = null;
    }
    delete this.observers[command];
  }


});

