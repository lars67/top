/**
 * Created by Victor on 18.07.2015.
 */
Ext.define('top.service.DB',{
    constructor:function (config) {
        var me = this;
        Ext.apply(this, config || {});
        me.openDB();
        return this;
    },

    openDB : function(){
        var me = this;
        this.db = new Dexie(window.user_name+'_topDatabase');
        this.db.version(1).stores({
            params: '&key, value',
            industries: '&symbol, industry',
            historical:'&symbol',
            news: '&link, provider, readed',
            symbolnews: '&symbol, value',
            listsecurity: '&t100, list',
            instruments: '&symbol'
       });
/*        this.db.version(2).stores({
            listsecurity: '&t100, list' ,
        });*/
        this.db.on('ready', function() {
            console.log('ready db');
        });
        this.db.open().then (function(){
            console.log ("opened");
        /*  me.checkInstruments()
              .then(function(recs){
                me.callback(!recs);
              })
              ['catch'](function(err){
            me.callback(true);
          });*/
            me.callback();
        })['catch']('NoSuchDatabaseError', function(e) {
            // Database with that name did not exist
            console.error ("Database not found");
            me.callback(true);
        })['catch'](function (e) {
            console.error ("Oh uh: " + e);
            me.callback(true);
        });
    },

    checkInstruments: function() {
       return DB.db.instruments
          .where('symbol')
          .startsWithIgnoreCase('symbol')
          .limit(2)
          .toArray()
    },
    getData:function(table, key) {
        return this.db[table].get(key)
    },
    setData:function(table, data){
        return this.db[table].put(data);

    },
    deleteData:function(table, key) {
        this.db[table]['delete'](key);
    },
    updateData:function(table, key, changes){ //only some fields
        return this.db[table].update(key, changes);

    },


    getParam:function(key) {
        return this.db.params.get(key)
    },
    setParam:function(key, value){
       return this.db.params.put({key:key, value:value});

    },
    deleteParam:function(key) {
        this.db.params['delete'](key);
    },
    //table operation
    clear:function(table) {
        return this.db.params['clear']();
    },
    deleteDB:function(){
        return this.db['delete']();
    },

});