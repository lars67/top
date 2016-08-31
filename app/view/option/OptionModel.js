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
      /*  {name:"Theoretical", dataIndex: "theor"},
        {name:"Theor(Bid)", dataIndex: "theorb"},
        {name:"Theor(Ask)", dataIndex: "theora"},
        {name:"Theor(Last)", dataIndex: "theorl"},
        {name:"IV bid", dataIndex: "theorvb"},
        {name:"IV ask", dataIndex: "theorva"},
        {name:"Delta"},
        {name:"Gamma"},
        {name:"Theta"},
        {name:"Vega"},
        {name:"Rho"},*/

        {name:"Strike", dataIndex: "strike"},
        {name:"Bid", dataIndex:"put_bid"},
        {name:"Ask", dataIndex:"put_ask"},
        {name:"Last", dataIndex:"put_lastPrice"},
        {name:"Volume", dataIndex:"put_volume"},
        {name:"Change", dataIndex:"put_change"},
        {name:"Percent Change", dataIndex:"put_percentChange"},
        {name:"Open Interest", dataIndex: "put_openInterest"},
        {name:"Implied Volatility", dataIndex: "put_impliedVolatility"},
       /* {name:"Bid(p)", dataIndex: "Bidp"},
        {name:"Offer(p)", dataIndex: "Offerp"},
        {name:"Last(p)", dataIndex: "Lastp"},
        {name:"Theoretical(p)", dataIndex: "theorp"},
        {name:"Theor(Bid)(p)", dataIndex: "theorbp"},
        {name:"Theor(Ask)(p)", dataIndex: "theorap"},
        {name:"Theor(Last)(p)", dataIndex: "theorlp"},
        {name:"IV bid(p)", dataIndex: "theorvbp"},
        {name:"IV ask(p)", dataIndex: "theorvap"},
        {name:"Delta(p)", dataIndex: "Deltap"},
        {name:"Gamma(p)", dataIndex: "Gammap"},
        {name:"Theta(p)", dataIndex: "Thetap"},
        {name:"Vega(p)", dataIndex: "Vegap"},
        {name:"Rho(p)", dataIndex: "Rhop"},*/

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