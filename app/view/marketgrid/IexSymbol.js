Ext.define('top.view.marketgrid.IexSymbol', {
    extend: 'Ext.Component',
    width: 400,
    height: 200,
    style : {border: '2px solid blue', padding:0},

    data :{symbol: 'BAC',
        logo:'',
        companyName: 'Title',
        website:'',
        sector:'',
        industry:'',
        description: 'Details'},
    tpl: [
        '<div style="float:left;border-bottom:2px solid blue;padding:0px;width:100%">',
        '<div style="display:table;float:left;padding:5px;width:72px;height:70px"><a href="{website}" style="width:72px;display:table-cell;vertical-align:middle" ><img src="{logo}" style="width:72px;" ',
        'onerror="'+"this.style.display='none'",
        '"/></a></div>',
        '<div style="float:left; height:72px;  position:relative;  margin-left:5px;  position:relative;">',
        '<div style="font-weight:bold;font-size:16px;width:320px; position:absolute;top:50%;margin-top:-18px;white-space: nowrap;overflow:hidden;text-overflow: ellipsis">{companyName}</div>',
        '<div style="font-size:12px;position:absolute;width:320px;top:50%;margin-top:2px;white-space: nowrap;overflow:hidden;text-overflow: ellipsis;">{sector} | {industry}</div>',
        '</div></div>',
        '<div style="clear:both; padding:5px;font-size:14px;">{description}</div>',
        '</div>'
    ]
});
