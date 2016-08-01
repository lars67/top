/**
 * Created by Victor on 11.06.2015.
 */
Ext.define('top.tools.YQLRequest', {

    get: function(sql, callback, staticPart, timeout){
        Ext.data.JsonP.request({
              url : 'https://query.yahooapis.com/v1/public/yql' + (staticPart || ''),
              params : {
                  q: sql
              },
                timeout:(timeout || 30000),
            success: function(result) {
                //console.log("ok");
                callback(result);
            },
            failure: function(){
                console.log("not ok");
                callback(null);
            }

        });
    }
});
/*
 https://ubuntuincident.wordpress.com/2010/12/17/extract-yahoo-stock-list/

 select * from html where url="http://biz.yahoo.com/p/sum_conameu.html" and xpath="//td/a[@href]"


 https://query.yahooapis.com/v1/public/yql?q=select%20*%20from%20html%20where%20url%3D%22http%3A%2F%2Fbiz.yahoo.com%2Fp%2Fsum_conameu.html%22%20%0Aand%20xpath%3D%22%2F%2Ftd%2Fa%5B%40href%5D%22&diagnostics=true
 */