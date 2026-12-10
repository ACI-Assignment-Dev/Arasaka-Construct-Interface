import { LoginPage } from '../pages/LoginPage'
import { RegisterPage } from '../pages/RegisterPage'
import { ProtectedRoute } from '../features/auth/ProtectedRoute'
import { Route, Routes } from 'react-router'
import { DashboardPage } from '../pages/DashboardPage'
import { EditConstructPage } from '../pages/EditConstructPage'
import { NewConstructPage } from '../pages/NewConstructPage'
import { NotFoundPage } from '../pages/NotFoundPage'

export function AppRoutes() {
    return (
        <Routes>
            <Route path="/login" element={<LoginPage/>}/>
            <Route path="/register" element={<RegisterPage/>}/>
            <Route element={<ProtectedRoute/>}>
                <Route path="/" element={<DashboardPage/>}/>
                <Route path="/constructs/new" element={<NewConstructPage/>}/>
                <Route path="/constructs/:id" element={<DashboardPage/>}/>
                <Route path="/constructs/:id/edit" element={<EditConstructPage/>}/>
                <Route path="*" element={<NotFoundPage/>}/>
            </Route>
        </Routes>
    )
}
