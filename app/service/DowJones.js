/**
 * Created by Victor on 19.10.2015.
 */
/*
 http://www.iso15022.org/mic/homepagemic.htm

http://services.dowjones.com/autocomplete/data?q=san
{"chartingSymbol":"STOCK/US/XNYS/SAN","company":"Banco Santander S.A. ADR","country":"US","djnSymbol":"SAN","exchange":"U.S.: NYSE","exchangeIsoCode":"XNYS","isFuture":false,"factivaCode":"BNCSTD","ticker":"SAN","type":"Stock","score":1},
{"chartingSymbol":"STOCK/ES/XMCE/SAN","company":"Banco Santander S.A.","country":"ES","djnSymbol":"SAN","exchange":"Spain: Madrid","exchangeIsoCode":"XMCE","isFuture":false,"factivaCode":"BNCSTD","ticker":"ES:SAN","type":"Stock","score":0.705497563},
{"chartingSymbol":"STOCK/FR/XPAR/SAN","company":"Sanofi S.A.","country":"FR","djnSymbol":"SAN.FR","exchange":"France: Paris","exchangeIsoCode":"XPAR","isFuture":false,"factivaCode":"SANSYN","ticker":"FR:SAN","type":"Stock","score":0.6306785},
{"chartingSymbol":"STOCK/UK/XLON/SAN","company":"Banco Santander UK 10.375% Pfd.","country":"UK","djnSymbol":null,"exchange":"U.K.: London","exchangeIsoCode":"XLON","isFuture":false,"factivaCode":null,"ticker":"UK:SAN","type":"Stock","score":0.6193908},
{"chartingSymbol":"STOCK/NZ/XNZE/SAN","company":"Sanford Ltd.","country":"NZ","djnSymbol":"SAN.NZ","exchange":"New Zealand: NZX","exchangeIsoCode":"XNZE","isFuture":false,"factivaCode":"SANFNZ","ticker":"NZ:SAN","type":"Stock","score":0.619218349},
{"chartingSymbol":"FUND/TH/XMSTAR/SAN","company":"Sub Anan Open-End Fund","country":"TH","djnSymbol":null,"exchange":"Morningstar","exchangeIsoCode":"XMSTAR","isFuture":false,"factivaCode":null,"ticker":"TH:SAN","type":"Fund","score":0.594872653},
{"chartingSymbol":"STOCK/CH/XSWX/SAN","company":"Sanofi S.A.","country":"CH","djnSymbol":null,"exchange":"Switzerland: SWX","exchangeIsoCode":"XSWX","isFuture":false,"factivaCode":"SANSYN","ticker":"CH:SAN","type":"Stock","score":0.580355465},
{"chartingSymbol":"STOCK/MX/XMEX/SAN","company":"Banco Santander-Chile","country":"MX","djnSymbol":null,"exchange":"Mexico","exchangeIsoCode":"XMEX","isFuture":false,"factivaCode":null,"ticker":"MX:SAN","type":"Stock","score":0.579255342},
{"chartingSymbol":"STOCK/PL/XWAR/SAN","company":"Banco Santander S.A.","country":"PL","djnSymbol":null,"exchange":"Poland: Warsaw","exchangeIsoCode":"XWAR","isFuture":false,"factivaCode":null,"ticker":"PL:SAN","type":"Stock","score":0.5786031},
{"chartingSymbol":"STOCK/CL/XSGO/BSANTANDER","company":"Banco Santander-Chile","country":"CL","djnSymbol":"BSAC","exchange":"Chile: Santiago","exchangeIsoCode":"XSGO","isFuture":false,"factivaCode":"BNKSNT","ticker":"CL:BSANTANDER","type":"Stock","score":0.08254127}]


jQuery18303673736904747784_1445284032529({"error":null,"people":null,"privateCompanies":[],"suggestedTerms":null,"symbols":[{"chartingSymbol":"STOCK/US/XASE/EOX","company":"Emerald Oil Inc.","country":"US","djnSymbol":"EOX","exchange":"U.S.: NYSE MKT","exchangeIsoCode":"XASE","isFuture":false,"factivaCode":"WPTENT","ticker":"EOX","type":"Stock","score":1},{"chartingSymbol":"STOCK/CA/XTSX/EOX","company":"Euromax Resources Ltd.","country":"CA","djnSymbol":"EOX.V","exchange":"Canada: TSX Venture","exchangeIsoCode":"XTSX","isFuture":false,"factivaCode":"OMAXR","ticker":"CA:EOX","type":"Stock","score":0.653617},{"chartingSymbol":"STOCK/US/OOTC/EOXFF","company":"Euromax Resources Ltd.","country":"US","djnSymbol":"EOX.V","exchange":"U.S.: OTC","exchangeIsoCode":"OOTC","isFuture":false,"factivaCode":"OMAXR","ticker":"EOXFF","type":"Stock","score":0.0103166811}],"topics":null,"keywords":null,"newsCodes":null,"schools":null,"mwSearchLinks":null,"mwTopics":null,"organizations":null,"mlSymbols":null})
    */

Ext.define('top.service.DowJones', {
    lookup: function(symbol) {
        return new Ext.Promise(function (resolve, reject) {
            Ext.data.JsonP.request({
                url: "http://services.dowjones.com/autocomplete/data",
                params: {
                    q: symbol || 'SAN'
                },
                crossDomain: true,
                type: "GET",
                dataType: "json",
                scope: this,
                success: function (data) {
                    resolve(data.symbols);//['ResultSet']['Result']);
                },
                failure: function (er) {
                    reject(er);
                }
            });

        })
    }

});