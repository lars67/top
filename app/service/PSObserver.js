Ext.define('top.service.PSObserver', {

  constructor: function (config) {
    this.initConfig(config);
    this.observers = {};
    CONTROLLER.getPSService().init(function () {
    });
  },

  request: function (observer) {
    var me = this;
    CONTROLLER.getPSService().sendCommand(observer.command, observer.params, {
      one: true, decode: true, handler: function (data) {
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

