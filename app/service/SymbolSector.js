Ext.define('top.service.SymbolSector', {
    requires: [
        'top.tools.YQLRequest'
    ],
    statics : {
        cachedSectors :{},
        changed: false,
        save: function(){
            if (top.service.SymbolSector.cachedSectors && top.service.SymbolSector.changed) {
                DB.setParam('symbolSectors', top.service.SymbolSector.cachedSectors);
            }
        },
        load: function() {
            DB.getParam('symbolSectors').then(
                function(a){
                    if (a) {
                        top.service.SymbolSector.cachedSectors = a.value;
                    }
                }
            );
        }
    },
    getRowSymbolSector: function(row, callback) {
        var me =this;
        console.log('getRowSymbol '+row.Symbol);
        var sector=top.service.SymbolSector.cachedSectors[row.Symbol];

            if (typeof sector == 'undefined') {
                var r = Ext.create('top.tools.YQLRequest'),
                    tpath = '(//table[@class="yfnc_datamodoutline1"])[1]//table//tr[3]/td[2]/a/text()';
                r.get('select * from html where url="http://finance.yahoo.com/q/pr?s='+encodeURI(row.Symbol)+'" and ' +
                    "xpath='" + tpath + "'", function (result) {
                    sector = result.results[0] || '';
                    console.log('getRowSymbol>> '+row.Symbol+ " "+sector);
                    callback(row, sector );
                    //DB.db.industries.put({symbol:row.Symbol, industry: sector});
                    top.service.SymbolSector.cachedSectors[row.Symbol] =sector;
                    top.service.SymbolSector.changed = true;
                });
            } else {
                callback(row, sector);
            }



    }

});