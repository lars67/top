/**
 * Created by Victor on 14.07.2015.
 */
Ext.define('top.service.Login', {
    constructor:function (config) {
        Ext.apply(this, config || {});
        return this;
    },


    login: function(user, pwd){
        var deferred = new Ext.Deferred();
        Ext.Ajax.request({
            url:SETTINGS.loginUrl,
            params: {
                u: user,
                p: pwd,
            },
            method:'GET',
            scope:this, //the scope in which to execute the callbacks
            disableCaching:false,
            success:function (response) {
                console.log('+');
                var values = Ext.decode(response.responseText);
                console.log('+*');
                deferred.resolve(values);
            },
            failure:function (response, opts) {
                console.log('-');
                deferred.reject("Error loading Defaults.");
            }

        });
        return deferred.promise;
    }
});