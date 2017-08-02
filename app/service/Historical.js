Ext.define('top.service.Historical', {
    requires: [
        'top.tools.YQLRequest'
    ],
    getHistorical: function(symbol, oldestDate, callback) {
        var historicData=[], hasHistoricData = false,
            today = new Date(),
            attempt =  0,
            oldestData = oldestData || (new Date(2014,6,1));
            fields = ['Date','Open','High','Low','Close','Volume','Adj Close'];
            fieldsAlphavantag = ['1. open','2. high','3. low','4. close','6. volume', '5. adjusted close'];


        function loadDataAlphavantag(oldestDate) {
            var par = {
                function:'TIME_SERIES_DAILY_ADJUSTED',
                symbol:symbol,
                apikey: SETTINGS.apiKeyAlphavantage
            }
/*

 {
 "Meta Data": {
 "1. Information": "Daily Time Series with Splits and Dividend Events",
 "2. Symbol": "AA",
 "3. Last Refreshed": "2017-07-31",
 "4. Output Size": "Compact",
 "5. Time Zone": "US/Eastern"
 },
 "Time Series (Daily)": {
 "2017-07-31": {
 "1. open": "35.9700",
 "2. high": "36.4400",
 "3. low": "35.6650",
 "4. close": "36.4000",
 "5. adjusted close": "36.4000",
 "6. volume": "2137320",
 "7. dividend amount": "0.0000",
 "8. split coefficient": "1.0000"
 },
 */
            top.tools.Util.request('http://www.alphavantage.co/query?' +top.tools.Util.toQueryParams(par))
                . then ( function(request) {
                    var json = JSON.parse(request.currentTarget.response), obj;
                    try {
                        obj = json["Time Series (Daily)"];
                    } catch (err) {
                        callback([]);
                    }


                    if (obj) {
                        var rows = [];
                        Object.keys(obj).map( function(key){
                            var p = obj[key];
                             var row = [top.tools.Util.getYMDDate(key)];
                             row.push.apply(row, fieldsAlphavantag.map( function(nm) { return parseFloat(p[nm])}));
                             rows.push(row);
                        });
                        rows = rows.reverse();
                        DB.db.historical.put({symbol: symbol, data: rows});
                        callback(rows);
                    } else {
                        console.log("not ok");
                        callback([]);
                    }
                }, function(err) {
                    callback([]);
                });
        }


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
            attempt++;
            r.get("select * from csv where url='http://ichart.finance.yahoo.com/table.csv?" +
                top.tools.Util.toQueryParams(par)+"'",
                function(rows) {
                    var ar;
                    if (rows  && rows.query.results) {
                        rows = rows.query.results.row;
                        if (rows.length > 0 && !rows[0].col1) {
                            //404 Not Found
                            if(attempt < 2) {
                                Ext.defer(function() {
                                    loadData(oldestDate)
                                }, 1000);
                            } else {
                                callback([])
                            }
                        } else {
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
                        }
                    } else {
                        console.log("not ok");
                        callback([]);
                    }
                }, '?format=json&');
        }

        DB.db.historical.get(symbol).then( function(data){
            if (data && data.data) {
                historicData = data.data;
                hasHistoricData = !!historicData[0].col1;
            } else {
                loadDataAlphavantag();
            }
        })['finally']( function(i){
            if (!hasHistoricData) {
                //loadData(oldestData);
                loadDataAlphavantag();
            } else {
                callback(historicData );
            }
        });



    }

});

//C:\Users\Victor\AppData\Roaming\npm\;C:\Users\Victor\bin\Sencha\Cmd\5.0.0.160;C:\Program Files (x86)\NVIDIA Corporation\PhysX\Common;C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v7.0\bin;C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v7.0\libnvvp;C:\ProgramData\Oracle\Java\javapath;C:\Program Files (x86)\PC Connectivity Solution\;C:\Program Files (x86)\SenchaSDKTools-2.0.0-beta3;C:\Program Files (x86)\ImageMagick;C:\PHP7\;C:\Windows\system32;C:\Windows;C:\Windows\System32\Wbem;C:\Windows\System32\WindowsPowerShell\v1.0\;C:\Program Files\MySQL\MySQL Server 5.5\bin;C:\Program Files\TortoiseSVN\bin;C:\Program Files (x86)\Java\jre7\bin;D:\Tools\ANT\bin;c:\Python27\;c:\Program Files (x86)\Microsoft SQL Server\100\Tools\Binn\;c:\Program Files\Microsoft SQL Server\100\Tools\Binn\;c:\Program Files\Microsoft SQL Server\100\DTS\Binn\;c:\Program Files (x86)\Microsoft SQL Server\100\Tools\Binn\VSShell\Common7\IDE\;c:\Program Files (x86)\Microsoft SQL Server\100\DTS\Binn\;C:\Program Files (x86)\SenchaSDKTools-2.0.0-beta3\;d:\ffmpeg\bin;d:\tools\ffmpeg\bin\;C:\Program Files\MATLAB\R2013a\runtime\win64;C:\Program Files\MATLAB\R2013a\bin;C:\Users\Victor\AppData\Roaming\npm\node_modules\http-server\bin\http-server;C:\Program Files (x86)\PDFtk\bin\;%PATH%;%ANDROID_HOME%\tools;%ANDROID_HOME%\platform-tools;C:\Program Files\Git\cmd;C:\Program Files\cURL\bin;C:\Program Files (x86)\Windows Kits\8.1\Windows Performance Toolkit\;C:\Program Files\TortoiseGit\bin;C:\ProgramData\chocolatey\bin;C:\tools\python2;C:\Program Files\Microsoft SQL Server\110\Tools\Binn\;C:\ProgramData\ComposerSetup\bin;C:\Program Files (x86)\PuTTY\;C:\Program Files\Microsoft SQL Server\120\Tools\Binn\;C:\Program Files\Microsoft SQL Server\130\Tools\Binn\;C:\Program Files\nodejs\;C:\Program Files\dotnet\;C:\Program Files (x86)\Skype\Phone\
//C:\Users\vitsy\AppData\Roaming\npm\;C:\Users\vitsy\bin\Sencha\Cmd\5.0.0.160;C:\Program Files (x86)\NVIDIA Corporation\PhysX\Common;C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v7.0\bin;C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v7.0\libnvvp;C:\ProgramData\Oracle\Java\javapath;C:\Program Files (x86)\PC Connectivity Solution\;C:\Program Files (x86)\SenchaSDKTools-2.0.0-beta3;C:\Program Files (x86)\ImageMagick;C:\PHP7\;C:\Windows\system32;C:\Windows;C:\Windows\System32\Wbem;C:\Windows\System32\WindowsPowerShell\v1.0\;C:\Program Files\MySQL\MySQL Server 5.5\bin;C:\Program Files\TortoiseSVN\bin;C:\Program Files (x86)\Java\jre7\bin;D:\Tools\ANT\bin;c:\Python27\;c:\Program Files (x86)\Microsoft SQL Server\100\Tools\Binn\;c:\Program Files\Microsoft SQL Server\100\Tools\Binn\;c:\Program Files\Microsoft SQL Server\100\DTS\Binn\;c:\Program Files (x86)\Microsoft SQL Server\100\Tools\Binn\VSShell\Common7\IDE\;c:\Program Files (x86)\Microsoft SQL Server\100\DTS\Binn\;C:\Program Files (x86)\SenchaSDKTools-2.0.0-beta3\;d:\ffmpeg\bin;d:\tools\ffmpeg\bin\;C:\Program Files\MATLAB\R2013a\runtime\win64;C:\Program Files\MATLAB\R2013a\bin;C:\Users\vitsy\AppData\Roaming\npm\node_modules\http-server\bin\http-server;C:\Program Files (x86)\PDFtk\bin\;%PATH%;%ANDROID_HOME%\tools;%ANDROID_HOME%\platform-tools;C:\Program Files\Git\cmd;C:\Program Files\cURL\bin;C:\Program Files (x86)\Windows Kits\8.1\Windows Performance Toolkit\;C:\Program Files\TortoiseGit\bin;C:\ProgramData\chocolatey\bin;C:\tools\python2;C:\Program Files\Microsoft SQL Server\110\Tools\Binn\;C:\ProgramData\ComposerSetup\bin;C:\Program Files (x86)\PuTTY\;C:\Program Files\Microsoft SQL Server\120\Tools\Binn\;C:\Program Files\Microsoft SQL Server\130\Tools\Binn\;C:\Program Files\nodejs\;C:\Program Files\dotnet\;C:\Program Files (x86)\Skype\Phone\