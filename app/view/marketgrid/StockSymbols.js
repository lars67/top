/**
 * Created by Victor on 15.06.2015.
 */
Ext.define('top.view.marketgrid.StockSymbols', {
    requires: [
        'top.tools.Util',
        'top.tools.YQLRequest'
    ],

    statics: {
        stockSymbols : {},
        getSectorIndustrySymbols: function(id, callback){
            if (marketgrid.tools.StockSymbols.stockSymbols[id]){
                callback(marketgrid.tools.StockSymbols.stockSymbols[id])
            } else {
                var r = Ext.create('marketgrid.tools.YQLRequest'),
                    tpath = '//tr/td/font[@face="arial" and a[contains(@href,"finance")]] | //tr/td/font[a/@href="http://biz.yahoo.com/ic/' +
                        id + '.html"]/strong';
                r.get('select * from html where url="http://biz.yahoo.com/p/' + id + 'conameu.html" and ' +
                    "xpath='" + tpath + "'", function (result) {
                    var ar = result.results, symbols = [];
                    Ext.each(ar, function (l, ind) {
                        var xml = marketgrid.tools.Util.toXML(l);
                        var a = $(xml).find('>font > a'),
                            companyName = $(a[0]).text().trim(),
                            symbol = a.length <= 1 ? $($(xml).find('>font')).clone() //get only node text without other children text
                                .children()
                                .remove()
                                .end()
                                .text().replace(/[()]/g, '').trim()
                                : $(a[1]).text().trim();
                        symbols.push(symbol);
                        /*
                         "<font face="arial" size="-1"><a href="http://us.rd.yahoo.com/finance/industry/quote/colist/*http://biz.yahoo.com/p/a/a18.si.html">AEI?Corp Ltd</a> (A18.SI)</font>"
                         */
                        /*  for each (var company in results.font){
                         companyName = company.a[0];
                         symbol = company.a[1];
                         if(symbol == undefined)
                         symbol = company.text().toString().replace(/[()]/g,'').trim();
                         company = <company symbol={symbol} name={companyName} />
                         industry.appendChild(company);

                         */
                    });
                    top.view.marketgrid.StockSymbols.stockSymbols[id] = symbols.join('+');
                    callback(top.view.marketgrid.StockSymbols.stockSymbols[id]);
                });
            }
        }
    }



})