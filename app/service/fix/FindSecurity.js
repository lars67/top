/**
 * Created by Victor on 22.06.2016.
 */
Ext.define('top.service.fix.FindSecurity', {


  find: function(symbol, exs) {
    var me = this,
        exchanges = SETTINGS.fix.markets,
        deferred = new Ext.Deferred();
    if (exs){
      exchanges.unshift(exs);
    }
    findInd = 0;

    doFind();

    function findInExchange(exs, symbol) {
      var deferred = new Ext.Deferred();
      DB.db.listsecurity.get(exs).then(
          function (l) {
            if (l) {
              var sec = _.find(l.list, function (s) {
                return s[55] == symbol;
              })
              if (sec) {
                deferred.resolve({security:sec, exchange:exs});
              } else {
                deferred.reject();
              }
            } else {
              deferred.reject();
            }
          },function(){
            deferred.reject();
          });
      return deferred.promise;
    }

    function doFind() {
      findInExchange(exchanges[findInd], symbol).then(
          function (sec) {
            deferred.resolve(sec);
          },
          function () {
            findInd++;
            if (findInd >= exchanges.length) {
              if (symbol.split(".").length==2){
                symbol = symbol.split(".").shift();
                findInd =0;
                doFind();
              } else {
                deferred.reject();
              }

            } else {
              doFind();
            }
          }
      )
    }
    return deferred.promise;
 }


})