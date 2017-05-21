'use strict';

var Connection = require('tedious').Connection;
var Request = require('tedious').Request;
var TYPES = require('tedious').TYPES;


function mssql(config, callback) {

    var connection = new Connection(config);

    connection.on('connect', function(err) {
            console.log('OK '+err);
            callback(err);

        }
    );
    connection.on('error', function(err) {
            console.log('ERR '+err);
            callback(err);
        }
    );

    this.findUser = (login, callback) =>  {
        var sql = 'select * from  PS.dbo.users where login=@login';
        var request = new Request(sql, (err, rowCount) => {
                if (err || rowCount <= 0) {
                    console.log(err);
                    callback(false);
                }
            });
        request.addParameter('login', TYPES.VarChar, login);
        request.on('row', (columns) => {
            if (columns && columns.length > 0) {
            callback(true, columns);
        } else {
            callback(false);
        }
    });
        connection.execSql(request);

    };


    this.checkUser = (login, pwd, callback) =>  {
        var sql = 'select c.name from  PS.dbo.countries c, PS.dbo.users u  where login=@login and pwd=@pwd and getdate() < valid_till and u.country=c.country_id'
        var request = new Request(sql, (err, rowCount) => {
                if (err) {
                    console.log(err);
                    callback(false);
                }
            });
        request.addParameter('login', TYPES.VarChar, login);
        request.addParameter('pwd', TYPES.VarChar, pwd)

        request.on('row', (columns) => {
            if (columns && columns.length > 0) {
            callback(true, columns[0].value);
        } else {
            callback(false);
        }
    });
        connection.execSql(request);

    };


    this.addUser = (login, pwd, firstName, lastName, country, callback) => {

        const sql = `insert into PS.dbo.users 
		(login, pwd, can_login, type, name, second_name, valid_till,create_time, update_time, country) values 
		(@login, @pwd, 3, 2, @firstName,  @lastName, DATEADD(yyyy,1, getDate()), getDate(), getDate(), @country)`;
        const request = new Request(sql, (err, rowCount) => {
            if (err) {
                console.log(err);
                callback(false);
            } else {
                callback(true);
            }
        });
        request.addParameter('login', TYPES.VarChar, login);
        request.addParameter('pwd', TYPES.VarChar, pwd)
        request.addParameter('firstName', TYPES.VarChar, firstName);
        request.addParameter('lastName', TYPES.VarChar, lastName);
        request.addParameter('country', TYPES.SmallInt, country);
        connection.execSql(request);
    }

    this.close =  () => {
        connection.close();
    }
}

exports.mssql = mssql;