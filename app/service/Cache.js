Ext.define('top.service.Cache', {
    statics: {
      cache:{},
      CACHE_SIZE_MAX: 300,
      CACHE_SIZE: 100
    },
    constructor:function (config) {
        var me = this;
        me.load();
        CONTROLLER.on('beforeunload', function(){
            me.save();
        });
    },

    get: function(key) {
        return top.service.Cache.cache[key];
    },

    put: function(key, value) {
        top.service.Cache.cache[key] = value;

    },

    load: function() {
        DB.getParam('cache').then(
            function (data) {
                top.service.Cache.cache = data.value || {};
            },
            function () {
                top.service.Cache.cache = {};
            }
        )
    },
    save: function() {
        var l = Object.keys(top.service.Cache.cache).length;
        if (l > top.service.Cache.CACHE_SIZE_MAX) {
            for(var j= l-1; j > top.service.Cache.CACHE_SIZE; j--){
                delete top.service.Cache.cache[j];
            }
        }
        DB.setParam('cache', top.service.Cache.cache);
    }
});
