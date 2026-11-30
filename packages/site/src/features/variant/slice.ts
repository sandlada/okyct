import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export interface VariantUiState {
  selectedRole: string
}

const InitialVariantUiState: VariantUiState = {
  selectedRole: 'primary',
}

const variantUiSlice = createSlice({
  name: 'variantUi',
  initialState: InitialVariantUiState,
  reducers: {
    setSelectedRole(state, action: PayloadAction<string>) {
      state.selectedRole = action.payload
    },
  },
})

export const { setSelectedRole } = variantUiSlice.actions
export const variantReducer = variantUiSlice.reducer
