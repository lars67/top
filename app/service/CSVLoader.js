/**
 * Created by Victor on 12.08.2015.
 */
Ext.define('top.service.CSVLoader', {


    load: function(filek) {
        var me = this;
        me.load(CONTROLLER.dataPath+'/settings.json').then(
            function (serverSettings) {
                me.build = serverSettings.build;
                me.load(me.appendBuildNumber('/data/settings-user.json')).then(
                    function (settings) {
                        Ext.apply(me, settings);
                    },
                    function (error) {
                        // Do something on failure.
                    }).
                    always(function () {
                        var user_settings = localStorage[this.wsname + '_settings'];
                        if (user_settings) {
                            Ext.apply(me, user_settings);
                        }
                        Ext.apply(me, serverSettings);
                        callback();
                    });

            },
            function (error) {
                // Do something on failure.
            });
    },

    appendBuildNumber : function(url) {
        if (url.indexOf("?") > 0) {
            return url + "&topbld="+ this.build;
        } else {
            return url + "?topbld="+ this.build;
        }
    },

    load: function(url){
        var deferred = new Ext.Deferred();
        Ext.Ajax.request({
            url:url,
            method:'GET',
            scope:this, //the scope in which to execute the callbacks
            disableCaching:false,
            success:function (response) {
                var values = Ext.decode(response.responseText);
                deferred.resolve(values);
            },
            failure:function (response, opts) {
                deferred.reject("Error loading Defaults.");
            }

        });
        return deferred.promise;
    }


});
