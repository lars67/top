Ext.define('top.service.Historical', {
    requires: [
        'top.tools.YQLRequest'
    ],
    getHistorical: function(symbol, oldestDate, callback) {
        var historicData=[], hasHistoricData = false,
            today = new Date(),
            oldestData = oldestData || (new Date(2014,0,1));
            fields = ['Date','Open','High','Low','Close','Volume','Adj Close'];

        function loadData(oldestDate) {
            var par = {
                s:symbol,
                a: oldestDate.getMonth(),
                b: oldestDate.getDate(),
                c: oldestDate.getFullYear(),
                d: today.getMonth(),
                e: today.getDate(),
                f: today.getFullYear(),
                g:'d',
            }
            var r = Ext.create('top.tools.YQLRequest');
            r.get("select * from csv where url='http://ichart.finance.yahoo.com/table.csv?" +
                top.tools.Util.toQueryParams(par)+"'",
                function(rows) {
                    var ar;
                    if (rows  && rows.query.results) {
                        rows = rows.query.results.row;
                        console.log("historical ok");
                        var headers = rows.shift();
                        Ext.each(rows, function (row, rowN,trows) {
                            ar = [];
                            Ext.iterate(row, function (key, value) {
                                ar.push(ar.length==0 ? top.tools.Util.getYMDDate(value) : parseFloat(value));
                            });
                            trows[rowN] = [].concat(ar);
                        });
                        rows = rows.reverse();
                        DB.db.historical.put({symbol: symbol, data: rows});
                        callback(rows);
                    } else {
                        console.log("not ok");
                        callback([]);
                    }
                }, '?format=json&');
        }

        DB.db.historical.get(symbol).then( function(data){
            historicData = data.data;
            hasHistoricData = true;
        })['finally']( function(i){
            if (!hasHistoricData) {
                loadData(oldestData);
            } else {
                callback(historicData );
            }
        });


    }

});

