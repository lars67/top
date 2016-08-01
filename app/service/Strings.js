Ext.define('top.service.Strings', {
    strings:{},
    lang: 'en',
    wsname: 'testname',

    constructor:function (config) {
        Ext.apply(this, config || {});
        this.lang = localStorage[this.wsname + '_language'] || 'en';
        this.init();
        return this;
    },


    init: function() {
        var me = this;

        me.load(me.lang).then(
            function (strings) {
                // Do something with result.


            },
            function (error) {
                // Do something on failure.
            }).
            always(function () {
                // Do something whether call succeeded or failed
                me.callback();
            });
    },


    get:function(key){
        return this.strings[key] || key
    },

    load: function(lang){
        var deferred = new Ext.Deferred();
        Ext.Ajax.request({
            url:SETTINGS.appendBuildNumber(CONTROLLER.dataPath+'/strings' + (lang === 'en' ? '' : "-" + lang) +'.json') ,
            method:'GET',
            params:{lang:lang},
            scope:this, //the scope in which to execute the callbacks
            disableCaching:false,
            success:function (response) {
                console.log("lang-" + lang + " loaded"+" "+response.responseText);
                this.strings = Ext.decode(response.responseText);
                deferred.resolve(this.strings);
            },
            failure:function (response, opts) {
                deferred.reject("Error loading Strings.");
            }

        });
        return deferred.promise;
    }


});
