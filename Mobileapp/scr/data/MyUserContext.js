import React,{ createContext , useReducer} from "react";

const initialUserState = null;

const userReducer = (state, action) => {
    switch (action.type) {
        case 'login':
            return action.payload;
        case 'logout':
            return null;
        default:
            return state;
    }
};

export const MyUserContext = createContext();
export const MyDispatchContext = createContext();

export const MyUserProvider = ({ children }) => {
    const [user, dispatch] = useReducer(userReducer, initialUserState);

    return (
        <MyUserContext.Provider value={user}>
            <MyDispatchContext.Provider value={dispatch}>
                {children}
            </MyDispatchContext.Provider>
        </MyUserContext.Provider>
    );
};