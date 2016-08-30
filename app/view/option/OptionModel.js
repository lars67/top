/**
 * Created by Victor on 12.07.2015.
 */
Ext.define('top.view.option.OptionModel', {
    extend: 'Ext.app.ViewModel',
    alias: 'viewmodel.option',
    fields:[
        //'bid', 'ask', 'lastPrice','volume','change','percentChange', 'openInterest', 'impliedVolatility'],
        {name:"Bid", dataIndex:"call_bid"},
        {name:"Ask", dataIndex:"call_ask"},
        {name:"Last", dataIndex:"call_lastPrice"},
        {name:"Volume", dataIndex:"call_volume"},
        {name:"Change", dataIndex:"call_change"},
        {name:"Percent Change", dataIndex:"call_percentChange"},
        {name:"Open Interest", dataIndex: "call_openInterest"},
        {name:"Implied Volatility", dataIndex: "call_impliedVolatility"},
        {name:"Strike", dataIndex: "strike"},
        {name:"Bid(Put)", dataIndex:"put_bid"},
        {name:"Ask(Put)", dataIndex:"put_ask"},
        {name:"Last(Put)", dataIndex:"put_lastPrice"},
        {name:"Volume(Put)", dataIndex:"put_volume"},
        {name:"Change(Put)", dataIndex:"put_change"},
        {name:"Percent Change(P)", dataIndex:"put_percentChange"},
        {name:"Open Interest(P)", dataIndex: "put_openInterest"},
        {name:"Implied Volatility(P)", dataIndex: "put_impliedVolatility"},

    ],
    visibleColumns:["call_bid", "call_ask", "call_lastPrice", "call_volume", "call_change", "call_percentChange", "call_openInterest", "call_impliedVolatility",
        "strike",
        "put_bid", "put_ask", "put_lastPrice", "put_volume", "put_change", "put_percentChange", "put_openInterest", "put_impliedVolatility"],

        stores: {
        /*
        A declaration of Ext.data.Store configurations that are first processed as binds to produce an effective
        store configuration. For example:

        users: {
            model: 'Option',
            autoLoad: true
        }
        */
    },

    data: {
        /* This object holds the arbitrary data that populates the ViewModel and is then available for binding. */
    }
});