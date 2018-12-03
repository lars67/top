Ext.define('top.service.Historical', {
    requires: [
        'top.tools.YQLRequest'
    ],
    todayUpdated: {},
    getHistorical: function (symbol, range, symbolSource, callback) {
        var me = this,
           historicData = [], hasHistoricData = false,

            today = new Date(),
            attempt = 0,
            range = range || '1y';
        fields = ['Date', 'Open', 'High', 'Low', 'Close', 'Volume', 'Adj Close'];
        fieldsIEX = ['open', 'high', 'low', 'close', 'volume'];//, 'unadjustedClose'];

      /*top.tools.Util.request('`https://api.iextrading.com/1.0/ref-data/symbols', 15000)
          .then(function (request) {
             console.log('>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>',request)
          },
              function (err) {
                console.log('>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>',err);
              });*/

      function loadDataIEX() {
            top.tools.Util.request('https://api.iextrading.com/1.0/stock/' + encodeURI(symbol) + '/chart/' + range, 15000)
                .then(function (request) {
                    var json;
                    try {
                        json = JSON.parse(request.currentTarget.response);
                    } catch (err) {
                        callback([]);
                    }


                    if (json) {
                        var rows = [];
                        json.forEach(function (obj) {
                            var row = [top.tools.Util.getYMDDate(obj.date)];
                            row.push.apply(row, fieldsIEX.map(function (nm) {
                                return parseFloat(obj[nm])
                            }));
                            rows.push(row);
                        });
                        //rows = rows.reverse();
                        DB.db.historical.put({symbol: symbol + '_iex_' + range, data: rows});
                        callback(rows);
                    } else {
                        console.log("not ok");
                        callback([]);
                    }
                }, function (err) {
                    callback([]);
                });
        }

        function loadDataYahoo() {
            var q = encodeURI(symbol);
            top.tools.Util.request(SETTINGS.loginUrl + '/top/historical/?q='+encodeURI(symbol)+'&range='+range, 15000)
                .then(function (request) {
                    var rows;
                    try {
                        rows = JSON.parse(request.currentTarget.response);
                    } catch (err) {
                        callback([]);
                    }
                    if (rows && rows.result && rows.data) {
                        rows = rows.data;
                        rows.forEach(function (row) {
                            row[0] = top.tools.Util.getYMDDate(row[0]);
                        });
                        DB.db.historical.put({symbol: symbol + '__' + range, data: rows});
                        callback(rows);
                    } else {
                        console.log("not ok");
                        callback([]);
                    }
                }, function (err) {
                    callback([]);
                });
        }

        /*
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
         */
        var key = symbol + '_'+symbolSource+'_' + range;
        DB.db.historical.get(key).then(function (data) {
            if (data && data.data) {
                historicData = data.data;
                hasHistoricData = historicData.length > 0 && historicData[0][0] && historicData[0][1];
            }
        })['finally'](function (i) {
            if (!hasHistoricData) {
              loadDataIEX();
              me.todayUpdated[key] = true;
            } else {
              if (!me.todayUpdated[key]) {
                loadDataIEX();
                me.todayUpdated[key] = true;
              } else {
                callback(historicData);
              }
            }
        });


    }

});

//C:\Users\Victor\AppData\Roaming\npm\;C:\Users\Victor\bin\Sencha\Cmd\5.0.0.160;C:\Program Files (x86)\NVIDIA Corporation\PhysX\Common;C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v7.0\bin;C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v7.0\libnvvp;C:\ProgramData\Oracle\Java\javapath;C:\Program Files (x86)\PC Connectivity Solution\;C:\Program Files (x86)\SenchaSDKTools-2.0.0-beta3;C:\Program Files (x86)\ImageMagick;C:\PHP7\;C:\Windows\system32;C:\Windows;C:\Windows\System32\Wbem;C:\Windows\System32\WindowsPowerShell\v1.0\;C:\Program Files\MySQL\MySQL Server 5.5\bin;C:\Program Files\TortoiseSVN\bin;C:\Program Files (x86)\Java\jre7\bin;D:\Tools\ANT\bin;c:\Python27\;c:\Program Files (x86)\Microsoft SQL Server\100\Tools\Binn\;c:\Program Files\Microsoft SQL Server\100\Tools\Binn\;c:\Program Files\Microsoft SQL Server\100\DTS\Binn\;c:\Program Files (x86)\Microsoft SQL Server\100\Tools\Binn\VSShell\Common7\IDE\;c:\Program Files (x86)\Microsoft SQL Server\100\DTS\Binn\;C:\Program Files (x86)\SenchaSDKTools-2.0.0-beta3\;d:\ffmpeg\bin;d:\tools\ffmpeg\bin\;C:\Program Files\MATLAB\R2013a\runtime\win64;C:\Program Files\MATLAB\R2013a\bin;C:\Users\Victor\AppData\Roaming\npm\node_modules\http-server\bin\http-server;C:\Program Files (x86)\PDFtk\bin\;%PATH%;%ANDROID_HOME%\tools;%ANDROID_HOME%\platform-tools;C:\Program Files\Git\cmd;C:\Program Files\cURL\bin;C:\Program Files (x86)\Windows Kits\8.1\Windows Performance Toolkit\;C:\Program Files\TortoiseGit\bin;C:\ProgramData\chocolatey\bin;C:\tools\python2;C:\Program Files\Microsoft SQL Server\110\Tools\Binn\;C:\ProgramData\ComposerSetup\bin;C:\Program Files (x86)\PuTTY\;C:\Program Files\Microsoft SQL Server\120\Tools\Binn\;C:\Program Files\Microsoft SQL Server\130\Tools\Binn\;C:\Program Files\nodejs\;C:\Program Files\dotnet\;C:\Program Files (x86)\Skype\Phone\
//C:\Users\vitsy\AppData\Roaming\npm\;C:\Users\vitsy\bin\Sencha\Cmd\5.0.0.160;C:\Program Files (x86)\NVIDIA Corporation\PhysX\Common;C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v7.0\bin;C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v7.0\libnvvp;C:\ProgramData\Oracle\Java\javapath;C:\Program Files (x86)\PC Connectivity Solution\;C:\Program Files (x86)\SenchaSDKTools-2.0.0-beta3;C:\Program Files (x86)\ImageMagick;C:\PHP7\;C:\Windows\system32;C:\Windows;C:\Windows\System32\Wbem;C:\Windows\System32\WindowsPowerShell\v1.0\;C:\Program Files\MySQL\MySQL Server 5.5\bin;C:\Program Files\TortoiseSVN\bin;C:\Program Files (x86)\Java\jre7\bin;D:\Tools\ANT\bin;c:\Python27\;c:\Program Files (x86)\Microsoft SQL Server\100\Tools\Binn\;c:\Program Files\Microsoft SQL Server\100\Tools\Binn\;c:\Program Files\Microsoft SQL Server\100\DTS\Binn\;c:\Program Files (x86)\Microsoft SQL Server\100\Tools\Binn\VSShell\Common7\IDE\;c:\Program Files (x86)\Microsoft SQL Server\100\DTS\Binn\;C:\Program Files (x86)\SenchaSDKTools-2.0.0-beta3\;d:\ffmpeg\bin;d:\tools\ffmpeg\bin\;C:\Program Files\MATLAB\R2013a\runtime\win64;C:\Program Files\MATLAB\R2013a\bin;C:\Users\vitsy\AppData\Roaming\npm\node_modules\http-server\bin\http-server;C:\Program Files (x86)\PDFtk\bin\;%PATH%;%ANDROID_HOME%\tools;%ANDROID_HOME%\platform-tools;C:\Program Files\Git\cmd;C:\Program Files\cURL\bin;C:\Program Files (x86)\Windows Kits\8.1\Windows Performance Toolkit\;C:\Program Files\TortoiseGit\bin;C:\ProgramData\chocolatey\bin;C:\tools\python2;C:\Program Files\Microsoft SQL Server\110\Tools\Binn\;C:\ProgramData\ComposerSetup\bin;C:\Program Files (x86)\PuTTY\;C:\Program Files\Microsoft SQL Server\120\Tools\Binn\;C:\Program Files\Microsoft SQL Server\130\Tools\Binn\;C:\Program Files\nodejs\;C:\Program Files\dotnet\;C:\Program Files (x86)\Skype\Phone\