import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const CustomLineChart=(props)=>{
    return (
        <>
            <ResponsiveContainer>
                <LineChart
                width={300}
                height={300}
                data={props.data}
                margin={{
                    top: 5,
                    right: 30,
                    left: 20,
                    bottom: 5,
                }}
                >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey={props.value1.toString()} stroke="#8884d8" activeDot={{ r: 8 }} />
                <Line type="monotone" dataKey={props.value2.toString()} stroke="#82ca9d" />
                </LineChart>
            </ResponsiveContainer>
        </>
    );
}

export default CustomLineChart;