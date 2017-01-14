/**
 * Created by Victor on 14.07.2015.
 */
Ext.define('top.service.Login', {
    constructor:function (config) {
        Ext.apply(this, config || {});
        return this;
    },
    logined: function(token) {
        var me = this;
        var deferred = new Ext.Deferred();
        if (SETTINGS.loginMethod === 'dummy') {
            deferred.resolve({user:token, token:token, result:'ok'});
        } else {
            Ext.Ajax.request({
                url:SETTINGS.loginUrl+'/logined',
                method: 'POST',//SETTINGS.loginMethod,
                scope:this, //the scope in which to execute the callbacks
                params: {
                    token: token
                },
                disableCaching:true,
                success:function (response) {
                    deferred.resolve(Ext.decode(response.responseText));
                },
                failure:function (response, opts) {
                    deferred.reject("Error loading Defaults.");
                }
            });
        }
        return deferred.promise;
    },

    login: function(user, pwd){
        var me = this,
            deferred = new Ext.Deferred();
        if (SETTINGS.loginMethod === 'dummy'){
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
                    deferred.resolve({user:user, result:'ok', token:user});
                },
                failure:function (response, opts) {
                    console.log('-');
                    deferred.reject("Error loading Defaults.");
                }
            });
        } else {
            Ext.Ajax.request({
                url:SETTINGS.loginUrl +'/authenticate',
                params: {
                    u: user,
                    p: pwd,
                },
                method: SETTINGS.loginMethod,
                scope:this, //the scope in which to execute the callbacks
                disableCaching:false,
                success:function (response) {
                    console.log('+');
                    deferred.resolve(Ext.decode(response.responseText));

                },
                failure:function (response, opts) {
                    console.log('-');
                    deferred.reject("Error loading Defaults.");
                }
            });
        }
        return deferred.promise;
    },

    signin: function(values){
        var deferred = new Ext.Deferred();
            Ext.Ajax.request({
                url:SETTINGS.loginUrl +'/signin',
                params: values,
                method: 'POST',
                scope:this, //the scope in which to execute the callbacks
                disableCaching:true,
                success:function (response) {
                    console.log('+');
                    var resp = Ext.decode(response.responseText);
                    if (resp.error) {
                        deferred.reject(resp.error);
                    } else {
                        deferred.resolve(resp);
                    }

                },
                failure:function (response, opts) {
                    console.log('-');
                    deferred.reject("Error "+response.statusText);
                }
            });
        return deferred.promise;
    }


});