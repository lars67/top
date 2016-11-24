/**
 * Created by Victor on 11.08.2015.
 */
Ext.define('top.service.ServerFiles', {
    extend: 'Ext.util.Observable',
    requires: [
        'top.service.DB'
    ],
    mapSymboltoCountry : {},
    addedCountries: {},
    filled: false,
    /*getRowSymbolCountry: function(row) {
        var country,
            deferred = new Ext.Deferred();
        DB.db.symbolCountries.get(row.Symbol).then(
            function(c){
                country = c.CountryName || '' ;
                deferred.resolve(country)
            },
            function(err){
                deferred.reject(err);
            });
        return deferred.promise;
    },*/
    getCountry:function(symbol, exchDisp){
      var o, me = this, c =  this.mapSymboltoCountry[symbol];
      if (!c) {
          o = _.find(this.countries, function (c) {
              return c.Symbol == symbol;
          });
          if (o) {
              c = o.CountryName;
          } else if (!o && exchDisp) {
              o = this.exchangesExchDispMap[exchDisp];
              c = o || '';
          } else {
              if (!exchDisp) {
                  var r = Ext.create('top.service.YahooLookup');
                  r.lookup(symbol).then(
                    function(lookupResult) {
                        Ext.iterate(lookupResult, function(lr) {
                            var c = me.exchangesExchDispMap[lr.exchDisp];
                            if (c && !me.mapSymboltoCountry[lr.symbol]) {
                                me.mapSymboltoCountry[lr.symbol] = c;
                                if (!me.addedCountries[lr.symbol]) {
                                    me.addedCountries[lr.symbol] = c;
                                }
                            }
                        });
                    },
                      function(){
                      //no result
                      })
                 /* var dj = Ext.create('top.service.DowJones'),
                  dj.lookup(symbol).then(
                          function(rez){
                              console.log("dj=%j",rez)
                              var cObj =  _.find(rez, function(r){
                                  return r.ticker==symbol && (r.exchange == exchDisp || r.exchange.split(":").pop().replace(/^\s+|\s+$/g, "").indexOf(exchDisp) >= 0);
                              });
                              if (!cObj && rez.length>0) {
                                  console.log('set [0]');
                                  cObj = rez[0];
                              }
                              console.log(symbol+'->'+cObj.country);

                          },
                          function(err){
                              console.log(err);
                          }
                      );*/
              }
              //try to find exchDisp
              c= '';
          }
          this.mapSymboltoCountry[symbol] = c;
      }
      return c;
    },



setDatas: function(datas) {
        var me =this;
        me.countries = datas[0].value || datas[0];
        me.exchanges = datas[1].value || datas[1];
        me.groups = datas[2].value || datas[2];
        me.countriesRegions = datas[6].value || datas[6];
        me.groupItems = datas[3].value || datas[3];

        me.exchangesExchDispMap = {};
        Ext.each(me.exchanges, function(ex,i){
            me.exchangesExchDispMap[ex.ExchDisp] = ex.CountryName;
        });

        me.regions = _.groupBy(me.countriesRegions, function(c) {
            return c.region;
        });
        console.log("me.fix");
        me.fix =  datas[5].value || datas[5];
         me.fix.fieldMap = {};
        me.fix.fields.field.forEach(function(f){
            me.fix.fieldMap[f._number] = f;
        });
        me.fix.headerFieldMap = {};
        me.fix.header.field.forEach(function(f){
            me.fix.headerFieldMap[f._num] = f;
        });
        me.regions = _.keys(me.regions);
        me.filled = true;
        me.fireEvent('filled');
    },

    getData: function(nm, field, value) {
        var r =  _.find(this[nm], function(item){
            return item[field] == value;
        });
        return r;
    },

    fillDB: function() {
        var me = this;
        DB.getParam('build').then (
            function(v){
                if (!v || SETTINGS.build != v.value) {
                    me.load();
                } else {

                    Ext.Deferred.all([
                        DB.getParam('symbolCountries'),
                        DB.getParam('exchCountries'),
                        DB.getParam('groups'),
                        DB.getParam('groupItems'),
                        DB.getParam('newsProviders'),
                        DB.getParam('fix'),
                        DB.getParam('countriesRegions')
                    ]).then(
                        function(datas){
                            me.setDatas(datas);
                        },
                        function(err){
                            me.load();
                        });

                }
            },
            function(err) {
                me.load();
            }
        )
    },
    loadFile:function(url, columns) {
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
    },

    load:function() {
        function prepareGroups(groups){
            var rez = _.sortBy(groups, function (itm) {
                return itm.CountryCode
            });
            return rez;
        }
        var me = this, hasErr = false;
        var deferred = new Ext.Deferred();
        Ext.Deferred.all([me.loadFile(CONTROLLER.dataPath+'/symbolCountries.json'),
            me.loadFile(CONTROLLER.dataPath+'/exchDispMap.json'),
            me.loadFile(CONTROLLER.dataPath+'/groups.json'),
            me.loadFile(CONTROLLER.dataPath+'/groupItems.json'),
            me.loadFile(CONTROLLER.dataPath+'/newsProviders.json'),
            me.loadFile(CONTROLLER.dataPath+'/fix/fix44.json'),
            me.loadFile(CONTROLLER.dataPath+'/countries.json')]
        ).then(
          function(datas) {
              me.setDatas.call(me, datas);
              Ext.Deferred.all([DB.setParam('symbolCountries', datas[0]),
              DB.setParam('groups', prepareGroups(datas[2])),
              DB.setParam('groupItems', datas[3]),
              DB.setParam('newsProviders', datas[4]),
              DB.setParam('fix', datas[5]),
              DB.setParam('countriesRegions', datas[6])]
              ).then(function () {
                  DB.setParam('exchCountries', datas[1]).then(
                      function () {
                          DB.setParam('build', SETTINGS.build);
                      }
                  )
              })

          });


    },

    fillCountry:function(data){
        var me = this;
        data.forEach(function(d){
            d.country =  me.getCountry(d.Symbol) || '';
        });
    },
    findCountryByCurrency:function(cur) {
        if (cur === 'EUR') {
            return "European Union";
        } else {
            var obj =  this.countriesRegions.find(function(c){
                return  c.currency && c.currency.indexOf(cur) === 0  && c.base;
            });
            return obj ? obj.countryName : 'World';
        }
    },
    getCountryPair : function(recPair) {
        var j, me = this;
        recPair = recPair.replace(/[=\/\W]/g, '');
        var ar = [recPair.substr(0,3), recPair.substr(3)];
        for(j = 0; j < ar.length; j++ ) {
            ar[j] = me.findCountryByCurrency(ar[j]);

        }
        return ar;
    }


    /*
     http://services.dowjones.com/autocomplete/data?q=eox&it=fund,exchangetradedfund,stock,Index,Currency,Benchmark,Future,Bond&count=5&need=symbol,private-company&excludeexs=XBAH,XCNQ,XTNX,XCYS,XCAI,XSTU,XBER,XHAN,XTAE,XAMM,XKAZ,XKUW,XCAS,XMUS,XKAR,DSMD,XMIC,RTSX,XSAU,XBRA,XCOL,XADS,XDFM,XCAR,XMSTAR,XOSE&callback=jQuery18303673736904747784_1445284032529
     */
});